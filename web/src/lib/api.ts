/** Empty string = same-origin (use Vite `server.proxy` to forward /api → backend). */
const raw = import.meta.env.VITE_API_URL as string | undefined;
const base =
  raw === undefined || raw === ""
    ? ""
    : raw.replace(/\/$/, "");

export function getApiBaseUrl(): string {
  return base || `${typeof window !== "undefined" ? window.location.origin : "http://localhost:8080"} (proxied)`;
}

export async function apiJson<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  const hasBody = init?.body !== undefined && init?.body !== null;
  const isFormData = typeof FormData !== "undefined" && init?.body instanceof FormData;

  if (hasBody && !isFormData && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const res = await fetch(`${base}${path}`, {
    ...init,
    headers,
  });
  const text = await res.text();
  let json: unknown;
  try {
    json = text ? JSON.parse(text) : {};
  } catch {
    json = { raw: text };
  }
  if (!res.ok) {
    const err = json as { error?: { message?: string; code?: string } };
    const code = err.error?.code;
    const msg = err.error?.message;
    const combined = [code, msg].filter(Boolean).join(": ");
    throw new Error(combined || `HTTP ${res.status}`);
  }
  return json as T;
}
