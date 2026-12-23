export const GENERIC_LOAD_ERROR = "Unable to load birds. Please try again.";

export async function fetchJson<T>(url: string, fallbackMessage = GENERIC_LOAD_ERROR): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) {
    const body = await res.json().catch(() => null);
    throw new Error(body?.code === "rate_limited" ? body.error : fallbackMessage);
  }
  return res.json();
}
