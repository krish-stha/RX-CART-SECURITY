import {
  type ApiEnvelope,
} from "./types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ??
  "http://localhost:5000/api";

const UNSAFE_METHODS = new Set([
  "POST",
  "PUT",
  "PATCH",
  "DELETE",
]);

const CSRF_COOKIE_NAME =
  "csrfToken";

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

interface RequestOptions {
  method?: string;
  body?: unknown;
  formData?: FormData;
}

const readCookie = (
  name: string
): string | undefined => {
  if (
    typeof document === "undefined"
  ) {
    return undefined;
  }

  const encodedName =
    `${encodeURIComponent(name)}=`;

  const cookie = document.cookie
    .split("; ")
    .find((entry) =>
      entry.startsWith(encodedName)
    );

  if (!cookie) {
    return undefined;
  }

  return decodeURIComponent(
    cookie.slice(
      encodedName.length
    )
  );
};

const buildHeaders = (
  method: string
): Record<string, string> => {
  const headers: Record<string, string> = {};

  if (UNSAFE_METHODS.has(method)) {
    const csrfToken = readCookie(CSRF_COOKIE_NAME);
    if (csrfToken) {
      headers["X-CSRF-Token"] = csrfToken;
    }
  }

  return headers;
};

const getErrorMessage = async (
  response: Response
): Promise<string> => {
  try {
    const data = (await response.json()) as ApiEnvelope<unknown>;
    return data.message ?? "Request failed";
  } catch {
    return response.statusText || "Request failed";
  }
};

export async function api<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const {
    method = "GET",
    body,
    formData,
  } = options;

  const normalizedMethod =
    method.toUpperCase();

  const headers = buildHeaders(normalizedMethod);

  let requestBody:
    BodyInit | undefined;

  if (formData) {
    requestBody = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] =
      "application/json";

    requestBody =
      JSON.stringify(body);
  }

  const response = await fetch(
    `${API_BASE}${path}`,
    {
      method: normalizedMethod,
      headers,
      credentials: "include",
      body: requestBody,
    }
  );

  const data =
    (await response.json()) as
      ApiEnvelope<T>;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data.message ??
        "Request failed"
    );
  }

  return data.data as T;
}

export async function apiDownload(
  path: string
): Promise<{ blob: Blob; filename: string }> {
  const response = await fetch(`${API_BASE}${path}`, {
    method: "GET",
    credentials: "include",
  });

  if (!response.ok) {
    throw new ApiError(response.status, await getErrorMessage(response));
  }

  const disposition = response.headers.get("content-disposition") ?? "";
  const match = disposition.match(/filename="?([^";]+)"?/i);

  return {
    blob: await response.blob(),
    filename: match?.[1] ?? "download.csv",
  };
}

export async function apiUpload<T>(
  path: string,
  formData: FormData
): Promise<T> {
  const method = "POST";
  const response = await fetch(`${API_BASE}${path}`, {
    method,
    headers: buildHeaders(method),
    credentials: "include",
    body: formData,
  });

  const data = (await response.json()) as ApiEnvelope<T>;

  if (!response.ok) {
    throw new ApiError(
      response.status,
      data.message ?? "Upload failed"
    );
  }

  return data.data as T;
}