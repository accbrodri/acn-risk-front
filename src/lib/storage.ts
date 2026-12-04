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

// Proyecto seleccionado en la cabecera: se recuerda entre sesiones.
const SCOPE_KEY = "radar-riesgos-proyecto"

export function loadScope(): string | undefined {
  try {
    return localStorage.getItem(SCOPE_KEY) || undefined
  } catch {
    return undefined
  }
}

export function saveScope(proyecto: string | undefined) {
  try {
    if (proyecto) localStorage.setItem(SCOPE_KEY, proyecto)
    else localStorage.removeItem(SCOPE_KEY)
  } catch {
    /* almacenamiento no disponible */
  }
}
