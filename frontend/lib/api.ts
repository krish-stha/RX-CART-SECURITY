import { ApiEnvelope } from "./types";
const API_BASE =
  process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:5000/api";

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

export async function api<T>(
  path: string,
  options: RequestOptions = {}
): Promise<T> {
  const { method = "GET", body, formData } = options;

  const headers: Record<string, string> = {};
  let reqBody: BodyInit | undefined;

  if (formData) {
    reqBody = formData;
  } else if (body !== undefined) {
    headers["Content-Type"] = "application/json";
    reqBody = JSON.stringify(body);
  }

  const res = await fetch(`${API_BASE}${path}`, {
    method,
    headers,
    credentials: "include",
    body: reqBody,
  });

  const data = await res.json();

  if (!res.ok) {
    throw new ApiError(res.status, data.message ?? "Request failed");
  }

  return data.data as T;
}