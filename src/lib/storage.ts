// Solo la URL del webhook de Teams queda local: el back no la gestiona.
const KEY = "radar-riesgos-webhook"

export function loadWebhook(): string {
  try {
    return localStorage.getItem(KEY) ?? ""
  } catch {
    return ""
  }
}

export function saveWebhook(url: string) {
  localStorage.setItem(KEY, url)
}
