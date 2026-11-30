const TOKEN_KEY = "risk-krono-token"

export class ApiError extends Error {
  status: number

  constructor(status: number, message: string) {
    super(message)
    this.status = status
  }
}

export function getToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setToken(token: string): void {
  localStorage.setItem(TOKEN_KEY, token)
}

export function clearToken(): void {
  localStorage.removeItem(TOKEN_KEY)
}

export async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers)
  if (init.body !== undefined) headers.set("Content-Type", "application/json")
  const token = getToken()
  if (token) headers.set("Authorization", `Bearer ${token}`)

  const res = await fetch(path, { ...init, headers })
  if (!res.ok) {
    // El back responde {"error": "..."}; las rutas de auth pueden responder {"detail": "..."}.
    const body = (await res.json().catch(() => null)) as { error?: unknown; detail?: unknown } | null
    const message =
      typeof body?.error === "string" ? body.error : typeof body?.detail === "string" ? body.detail : res.statusText
    throw new ApiError(res.status, message)
  }
  const text = await res.text()
  return (text ? JSON.parse(text) : undefined) as T
}
