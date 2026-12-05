// Totales de Movimientos calculados en SQL sobre el filtro completo, sin el
// LIMIT de la lista. Los montos son TEXT decimal: se suman como centavos enteros
// (SUM de INTEGER es exacto; SUM de REAL acumularía deriva binaria).
import { desdeCentavos, signoMovimiento } from '@vaulto/shared/domain'
import type { TipoMovimiento } from '@vaulto/shared'

export interface FiltrosResumen {
  tipo: TipoMovimiento | null
  cuentaId: string | null
  categoriaId: string | null
  desde: string | null
  hasta: string | null
}

export interface ResumenMovimientos {
  entradas: string
  salidas: string
  neto: string
  cantidad: number
}

export interface FilaAgregada {
  tipo: TipoMovimiento
  es_origen: number
  es_destino: number
  cantidad: number
  centavos: number
}

// Mismos filtros que la lista (useMovimientos), agrupados por lo que define el signo.
export const SQL_RESUMEN_MOVIMIENTOS = `SELECT m.tipo AS tipo,
        CASE WHEN ? IS NOT NULL AND m.cuenta_id = ? THEN 1 ELSE 0 END AS es_origen,
        CASE WHEN ? IS NOT NULL AND m.cuenta_destino_id = ? THEN 1 ELSE 0 END AS es_destino,
        COUNT(*) AS cantidad,
        SUM(CAST(ROUND(CAST(m.monto AS REAL) * 100) AS INTEGER)) AS centavos
     FROM movimiento m
     WHERE m.espacio_id = ? AND m.deleted_at IS NULL
       AND (? IS NULL OR m.tipo = ?)
       AND (? IS NULL OR m.cuenta_id = ? OR m.cuenta_destino_id = ?)
       AND (? IS NULL OR m.categoria_id = ?)
       AND (? IS NULL OR julianday(m.fecha) >= julianday(?))
       AND (? IS NULL OR julianday(m.fecha) < julianday(?))
     GROUP BY m.tipo, es_origen, es_destino`

export function parametrosResumen(espacioId: string | null, f: FiltrosResumen): unknown[] {
  return [
    f.cuentaId, f.cuentaId, f.cuentaId, f.cuentaId,
    espacioId ?? '',
    f.tipo, f.tipo,
    f.cuentaId, f.cuentaId, f.cuentaId,
    f.categoriaId, f.categoriaId,
    f.desde, f.desde,
    f.hasta, f.hasta,
  ]
}

/** Aplica la semántica de signo del dominio a las filas agregadas. */
export function resumirAgregados(filas: readonly FilaAgregada[], cuentaId: string | null): ResumenMovimientos {
  let entradas = 0
  let salidas = 0
  let cantidad = 0
  for (const fila of filas) {
    cantidad += Number(fila.cantidad)
    const signo = signoMovimiento(
      {
        tipo: fila.tipo,
        monto: '0',
        cuenta_id: fila.es_origen ? (cuentaId ?? '') : '',
        cuenta_destino_id: fila.es_destino ? cuentaId : null,
      },
      cuentaId,
    )
    const centavos = Number(fila.centavos ?? 0)
    if (signo === 1) entradas += centavos
    else if (signo === -1) salidas += centavos
  }
  return {
    entradas: desdeCentavos(entradas),
    salidas: desdeCentavos(salidas),
    neto: desdeCentavos(entradas - salidas),
    cantidad,
  }
}
