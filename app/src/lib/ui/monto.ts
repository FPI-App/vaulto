// Lógica pura de la entrada de monto en COP (sin React ni dependencias nativas).
// El campo guarda solo dígitos como string: nunca float. El valor decimal
// exacto que esperan los repos se obtiene con `normalizarMontoInput` del
// dominio compartido a partir de esos dígitos (p. ej. '1250000' -> '1250000.00').

/** numeric(14,2) admite 12 dígitos enteros. */
export const MAX_DIGITOS_MONTO = 12

/** Quita todo lo que no sea dígito y los ceros a la izquierda ('0012' -> '12'; solo ceros -> '0'). */
export function limpiarDigitos(texto: string): string {
  const digitos = texto.replace(/\D/g, '')
  if (!digitos) return ''
  const sinCeros = digitos.replace(/^0+/, '')
  return sinCeros || '0'
}

/** `$ 1.250.000` (es-CO, sin centavos). Vacío si no hay dígitos. Agrupa a mano: no depende de Intl. */
export function formatearDigitos(digitos: string): string {
  if (!digitos) return ''
  return `$ ${digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.')}`
}

/**
 * Texto pegado → dígitos del entero. Reconoce la convención es-CO («1.250.000,50»)
 * y la de punto decimal («1250000.50»): los centavos se descartan, no se leen como pesos.
 * Devuelve null si no hay ningún dígito.
 */
export function digitosDePegado(texto: string): string | null {
  let t = texto.trim().replace(/[\s\u00A0$]/g, '')
  if (!/\d/.test(t)) return null
  // Coma decimal al final (1-2 dígitos): es-CO.
  t = t.replace(/,\d{1,2}$/, '')
  // Punto decimal al final (1-2 dígitos) sin otro separador de miles de 3: 1250000.50
  if (/^\d+\.\d{1,2}$/.test(t)) t = t.replace(/\.\d{1,2}$/, '')
  return limpiarDigitos(t)
}

/**
 * Cambio de texto del campo → nuevos dígitos.
 * - Escribir o borrar un carácter: se toman los dígitos del texto.
 * - Borrar un separador (el texto se acorta pero los dígitos no cambian): se quita el
 *   último dígito, para que el usuario nunca quede atascado detrás de un punto.
 * - Pegar (cambio de más de un carácter): se interpreta el formato del texto.
 * - Más de 12 dígitos: se ignora el cambio.
 */
export function aplicarCambio(previo: string, textoNuevo: string): string {
  const textoPrevio = formatearDigitos(previo)
  const delta = textoNuevo.length - textoPrevio.length
  let digitos: string | null
  // Campo vaciado (o solo «$ »): sin monto.
  if (textoNuevo.replace(/[\s$]/g, '') === '') return ''
  if (Math.abs(delta) > 1) {
    digitos = digitosDePegado(textoNuevo) ?? previo
  } else {
    digitos = limpiarDigitos(textoNuevo)
    if (delta < 0 && digitos === previo && previo !== '') digitos = limpiarDigitos(previo.slice(0, -1))
  }
  if (digitos.length > MAX_DIGITOS_MONTO) return previo
  return digitos
}

/** Dígitos → valor decimal exacto numeric(14,2) como string, o null si está vacío. */
export function digitosADecimal(digitos: string): string | null {
  return digitos ? `${digitos}.00` : null
}

/** Texto es-CO de la DB/inputs previos ('25.000', '25.000,50') → { dígitos del entero, centavos }. */
export function separarEntradaInicial(texto: string | null | undefined): { digitos: string; centavos: string } {
  const t = (texto ?? '').trim().replace(/[\s\u00A0$]/g, '')
  const m = /^(.*?),(\d{1,2})$/.exec(t)
  const entero = m ? m[1]! : t
  return { digitos: limpiarDigitos(entero), centavos: m ? m[2]!.padEnd(2, '0') : '00' }
}

/**
 * Valor a guardar al editar. El campo es solo de pesos enteros; si el registro
 * original tenía centavos y el usuario no tocó el monto, se conservan (abrir y
 * guardar nunca cambia el valor). Devuelve texto aceptado por `normalizarMontoInput`.
 */
export function montoParaGuardar(digitos: string, inicial?: string | null): string {
  if (!digitos) return ''
  const original = separarEntradaInicial(inicial)
  if (original.centavos !== '00' && original.digitos === digitos) return `${digitos},${original.centavos}`
  return digitos
}

/** Lectura para lector de pantalla: «1 peso», «1.250.000 pesos». */
export function lecturaMonto(digitos: string): string {
  if (!digitos) return 'Sin monto'
  return `${digitos.replace(/\B(?=(\d{3})+(?!\d))/g, '.')} ${digitos === '1' ? 'peso' : 'pesos'}`
}
