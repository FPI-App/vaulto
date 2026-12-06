// Lógica pura: ¿un formulario tiene cambios sin guardar? (sin React ni nativo)

export type ValorFormulario = string | number | boolean | null | undefined

/**
 * Compara los valores actuales con los iniciales campo a campo. Los textos se
 * comparan sin espacios en los extremos y `null`, `undefined` y `''` cuentan
 * igual (un campo opcional vacío no es un cambio).
 */
export function hayCambios(actual: Record<string, ValorFormulario>, inicial: Record<string, ValorFormulario>): boolean {
  const claves = new Set([...Object.keys(actual), ...Object.keys(inicial)])
  for (const clave of claves) {
    if (normalizar(actual[clave]) !== normalizar(inicial[clave])) return true
  }
  return false
}

function normalizar(valor: ValorFormulario): string | number | boolean {
  if (valor === null || valor === undefined) return ''
  return typeof valor === 'string' ? valor.trim() : valor
}
