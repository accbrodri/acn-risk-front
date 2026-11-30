import type { Role } from "@/domain/roles"
import { ApiError, clearToken, request } from "@/lib/http"

export interface User {
  id: number
  full_name: string
  email: string
  role: Role
}

interface TokenResponse {
  access_token: string
  token_type: string
}

export function login(email: string, password: string): Promise<TokenResponse> {
  return request<TokenResponse>("/auth/login", {
    method: "POST",
    body: JSON.stringify({ email, password }),
  })
}

export async function getMe(): Promise<User> {
  try {
    return await request<User>("/auth/me")
  } catch (e) {
    if (e instanceof ApiError && e.status === 401) clearToken()
    throw e
  }
}
