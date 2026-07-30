export interface CsvRow {
  [key: string]: string;
}

const DANGEROUS_SPREADSHEET_PREFIX = /^[=+\-@\t\r]/;

export const escapeCsvCell = (value: unknown): string => {
  let text = value === null || value === undefined ? "" : String(value);

  if (DANGEROUS_SPREADSHEET_PREFIX.test(text)) {
    text = `'${text}`;
  }

  return `"${text.replace(/"/g, '""')}"`;
};

export const createCsv = (
  headers: string[],
  rows: Array<Record<string, unknown>>
): string => {
  const lines = [
    headers.map(escapeCsvCell).join(","),
    ...rows.map((row) =>
      headers.map((header) => escapeCsvCell(row[header])).join(",")
    ),
  ];

  return `\uFEFF${lines.join("\r\n")}\r\n`;
};

export const parseCsv = (input: string): CsvRow[] => {
  const text = input.replace(/^\uFEFF/, "");
  const records: string[][] = [];

  let record: string[] = [];
  let field = "";
  let quoted = false;

  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    const next = text[index + 1];

    if (quoted) {
      if (char === '"' && next === '"') {
        field += '"';
        index += 1;
      } else if (char === '"') {
        quoted = false;
      } else {
        field += char;
      }
      continue;
    }

    if (char === '"') {
      quoted = true;
    } else if (char === ",") {
      record.push(field);
      field = "";
    } else if (char === "\n") {
      record.push(field.replace(/\r$/, ""));
      if (record.some((value) => value.trim() !== "")) {
        records.push(record);
      }
      record = [];
      field = "";
    } else {
      field += char;
    }
  }

  if (quoted) {
    throw new Error("CSV contains an unterminated quoted field");
  }

  record.push(field.replace(/\r$/, ""));
  if (record.some((value) => value.trim() !== "")) {
    records.push(record);
  }

  if (records.length === 0) {
    return [];
  }

  const headers = records[0].map((header) => header.trim().toLowerCase());

  if (headers.some((header) => !header)) {
    throw new Error("CSV contains an empty column header");
  }

  if (new Set(headers).size !== headers.length) {
    throw new Error("CSV contains duplicate column headers");
  }

  return records.slice(1).map((values) => {
    const row: CsvRow = {};
    headers.forEach((header, index) => {
      row[header] = (values[index] ?? "").trim();
    });
    return row;
  });
};