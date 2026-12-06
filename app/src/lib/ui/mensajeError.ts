// Traduce errores técnicos a copy humano con una acción posible. Es la única
// vía para mostrar un error al usuario: nunca se pasa `String(e)` ni
// `e.message` directo a una alerta o a un campo (pueden traer SQL, URLs o
// mensajes del proveedor de autenticación en inglés).

export interface OpcionesMensajeError {
  /** Lo que se intentaba, en infinitivo: «guardar el gasto». Por defecto «completar la operación». */
  accion?: string
}

type Clase = 'credenciales' | 'correo-sin-confirmar' | 'usuario-existente' | 'contrasena-debil' | 'limite' | 'red' | 'dominio' | 'desconocido'

/** Mensajes en español que lanzan los repos y el dominio compartido: son seguros de mostrar tal cual. */
const MENSAJES_DE_DOMINIO = [
  /ya no existe en este espacio/i,
  /no est[aá] disponible/i,
  /supera el saldo pendiente/i,
  /supera el monto permitido/i,
  /monto (admite|debe|inicial)/i,
  /ya est[aá] ocupado/i,
  /obligatorios/i,
  /admite entre|admite 500|admite hasta/i,
  /URL HTTPS/i,
  /prioridad debe/i,
  /fecha l[ií]mite no es v[aá]lida/i,
  /conflicto ya no est[aá] pendiente/i,
  /Inicia sesi[oó]n para continuar/i,
  /Conservamos tus datos/i,
  /No encontramos tu perfil/i,
]

function textoDe(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  if (error && typeof error === 'object' && 'message' in error && typeof (error as { message: unknown }).message === 'string') {
    return (error as { message: string }).message
  }
  return ''
}

/** Clasifica por contenido del mensaje; no depende de la clase del error (Supabase no exporta las suyas de forma estable). */
export function clasificarError(error: unknown): Clase {
  const texto = textoDe(error)
  if (/invalid login credentials|invalid credentials/i.test(texto)) return 'credenciales'
  if (/email not confirmed|not confirmed/i.test(texto)) return 'correo-sin-confirmar'
  if (/already registered|already been registered|user already exists/i.test(texto)) return 'usuario-existente'
  if (/password should be|weak password|at least \d+ characters/i.test(texto)) return 'contrasena-debil'
  if (/rate limit|too many requests|over_email_send_rate_limit|for security purposes/i.test(texto)) return 'limite'
  if (/network request failed|failed to fetch|fetch failed|timeout|timed out|offline|ENOTFOUND|ECONNREFUSED|ECONNRESET|AuthRetryableFetchError/i.test(texto)) return 'red'
  if (MENSAJES_DE_DOMINIO.some((re) => re.test(texto))) return 'dominio'
  return 'desconocido'
}

/**
 * Copy humano para un error. Conserva las distinciones útiles de autenticación
 * (credenciales inválidas, correo sin confirmar, cuenta existente, límite de
 * intentos) y los mensajes de dominio ya redactados para el usuario; todo lo
 * demás se reduce a «No pudimos …» con una acción.
 *
 * @example mensajeError(e, { accion: 'guardar el gasto' })
 * // «No pudimos guardar el gasto. Revisa tu conexión e inténtalo de nuevo.»
 */
export function mensajeError(error: unknown, opciones: OpcionesMensajeError = {}): string {
  const accion = opciones.accion ?? 'completar la operación'
  switch (clasificarError(error)) {
    case 'credenciales':
      return 'El correo o la contraseña no coinciden. Revísalos e inténtalo de nuevo.'
    case 'correo-sin-confirmar':
      return 'Aún no confirmas tu correo. Abre el enlace que te enviamos y vuelve a intentarlo.'
    case 'usuario-existente':
      return 'Ya existe una cuenta con ese correo. Inicia sesión o recupera tu contraseña.'
    case 'contrasena-debil':
      return 'La contraseña es muy corta o débil. Elige una más larga e inténtalo de nuevo.'
    case 'limite':
      return 'Hiciste varios intentos seguidos. Espera unos minutos e inténtalo de nuevo.'
    case 'red':
      return `No pudimos ${accion}. Revisa tu conexión e inténtalo de nuevo.`
    case 'dominio': {
      const texto = textoDe(error).trim()
      return /[.!?]$/.test(texto) ? texto : `${texto}.`
    }
    default:
      return `No pudimos ${accion}. Inténtalo de nuevo; si sigue pasando, cierra y vuelve a abrir la app.`
  }
}
