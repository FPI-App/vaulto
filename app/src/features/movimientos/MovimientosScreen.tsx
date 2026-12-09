// Lista de movimientos con filtros (issue #10). Dueño: lmilo (Track A).
import { usePowerSync } from '@powersync/react-native'
import { useRouter } from 'expo-router'
import ArrowLeftRight from 'lucide-react-native/icons/arrow-left-right'
import Pencil from 'lucide-react-native/icons/pencil'
import ReceiptText from 'lucide-react-native/icons/receipt-text'
import SlidersHorizontal from 'lucide-react-native/icons/sliders-horizontal'
import Tags from 'lucide-react-native/icons/tags'
import Trash from 'lucide-react-native/icons/trash'
import { useMemo, useState } from 'react'
import { FlatList, Pressable, StyleSheet, View } from 'react-native'
import {
  formatCOP,
  rangoDeMes,
  signoMovimiento,
  type TipoMovimiento,
} from '@vaulto/shared'

import { Amount, type AmountKind } from '@/components/Amount'
import { Button } from '@/components/Button'
import { CategoriaIcon } from '@/components/CategoriaIcon'
import { Card } from '@/components/Card'
import { Chips } from '@/components/Chips'
import { EmptyState } from '@/components/EmptyState'
import { FilaDeslizable } from '@/components/FilaDeslizable'
import { IconBadge } from '@/components/IconBadge'
import { ListRow } from '@/components/ListRow'
import { FilaAnimada } from '@/components/motion/Entrada'
import { CargandoLista } from '@/components/motion/Skeleton'
import { Screen } from '@/components/Screen'
import { useSnackbar } from '@/components/Snackbar'
import { Text } from '@/components/Text'
import { useCategorias } from '@/features/categorias/data/useCategorias'
import { useCuentas } from '@/features/cuentas/data/useCuentas'
import { useEspacioActual } from '@/lib/espacio/useEspacioActual'
import { haptics } from '@/lib/haptics'
import { showAlert } from '@/lib/ui/alert'
import { mensajeError } from '@/lib/ui/mensajeError'
import { useHolguraTabBar } from '@/lib/ui/useHolguraTabBar'
import { component, layout, useTheme } from '@/theme'

import { eliminarMovimiento, restaurarMovimiento } from './data/movimientosRepo'
import { useMovimientos, useResumenMovimientos, type MovimientoListado } from './data/useMovimientos'
import { claveDia, etiquetaDia, parseFecha } from './fechas'

type Periodo = 'mes' | 'mes_anterior' | 'todo'
type FiltroTipo = 'todos' | TipoMovimiento
const TODAS = '__todas__'

export function MovimientosScreen() {
  const theme = useTheme()
  const holguraTabBar = useHolguraTabBar()
  const router = useRouter()
  const { espacioId } = useEspacioActual()
  const { cuentas } = useCuentas(espacioId)
  const db = usePowerSync()
  const { mostrar } = useSnackbar()

  const [periodo, setPeriodo] = useState<Periodo>('mes')
  const [tipo, setTipo] = useState<FiltroTipo>('todos')
  const [cuentaId, setCuentaId] = useState<string>(TODAS)
  const [categoriaId, setCategoriaId] = useState<string>(TODAS)
  // Cuenta y categoría van plegadas: con periodo y tipo ya hay dos filas de chips.
  const [masFiltros, setMasFiltros] = useState(false)
  const filtroExtra = cuentaId !== TODAS || categoriaId !== TODAS
  const verMasFiltros = masFiltros || filtroExtra
  // El filtro de categoría solo aplica a gastos o ingresos (las transferencias no tienen).
  const tipoConCategoria = tipo === 'ingreso' || tipo === 'egreso' ? tipo : null
  const { categorias } = useCategorias(espacioId, tipoConCategoria ?? 'egreso')

  const rango = useMemo(() => {
    if (periodo === 'todo') return { desde: null, hasta: null }
    return rangoDeMes(new Date(), periodo === 'mes' ? 0 : -1)
  }, [periodo])

  const cuentaFiltro = cuentaId === TODAS ? null : cuentaId
  const categoriaFiltro = tipoConCategoria && categoriaId !== TODAS ? categoriaId : null
  const filtros = {
    tipo: tipo === 'todos' ? null : tipo,
    cuentaId: cuentaFiltro,
    categoriaId: categoriaFiltro,
    ...rango,
  }
  const { movimientos, cargando } = useMovimientos(espacioId, filtros)
  // Totales por agregado SQL: no dependen del tope de filas de la lista.
  const resumen = useResumenMovimientos(espacioId, filtros)
  const secciones = useMemo(() => agruparPorDia(movimientos), [movimientos])

  // Eliminar desde la lista: sin confirmación previa porque Deshacer es real
  // (borrado lógico + restaurarMovimiento).
  function eliminar(m: MovimientoListado) {
    if (!espacioId) return
    eliminarMovimiento(db, espacioId, m.id)
      .then(() => {
        haptics.deshacer()
        mostrar({
          mensaje: 'Movimiento eliminado',
          accion: {
            etiqueta: 'Deshacer',
            alPresionar: () => {
              restaurarMovimiento(db, espacioId, m.id).catch((e) =>
                showAlert('No se pudo deshacer', mensajeError(e, { accion: 'restaurar el movimiento' })),
              )
            },
          },
        })
      })
      .catch((e) => {
        haptics.error()
        showAlert('No se pudo eliminar', mensajeError(e, { accion: 'eliminar el movimiento' }))
      })
  }

  const hayFiltros = periodo !== 'todo' || tipo !== 'todos' || cuentaFiltro !== null || categoriaFiltro !== null

  return (
    <Screen
      edges={['top']}
      title="Movimientos"
      headerRight={
        <Button
            label="Categorías"
            variant="ghost"
            size="md"
            icon={Tags}
            onPress={() => router.push('/categorias')}
          />
      }
    >
      <FlatList
        data={secciones}
        keyExtractor={(s) => s.clave}
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ paddingBottom: holguraTabBar }}
        ListHeaderComponent={
          <View style={{ marginBottom: theme.space.sm }}>
            <View style={{ gap: theme.space.sm, marginBottom: theme.space.lg }}>
              <Chips<Periodo>
                accessibilityLabel="Periodo"
                value={periodo}
                onChange={setPeriodo}
                options={[
                  { value: 'mes', label: 'Este mes' },
                  { value: 'mes_anterior', label: 'Mes pasado' },
                  { value: 'todo', label: 'Todo' },
                ]}
              />
              <Chips<FiltroTipo>
                accessibilityLabel="Tipo de movimiento"
                value={tipo}
                onChange={(nuevo) => {
                  setTipo(nuevo)
                  setCategoriaId(TODAS)
                }}
                options={[
                  { value: 'todos', label: 'Todos' },
                  { value: 'egreso', label: 'Gastos' },
                  { value: 'ingreso', label: 'Ingresos' },
                  { value: 'transferencia', label: 'Transferencias' },
                ]}
              />
              {verMasFiltros ? (
                <>
                {cuentas.length > 1 ? (
                  <Chips
                    accessibilityLabel="Cuenta"
                    value={cuentaId}
                    onChange={setCuentaId}
                    options={[{ value: TODAS, label: 'Todas las cuentas' }, ...cuentas.map((c) => ({ value: c.id, label: c.nombre }))]}
                  />
                ) : null}
                {tipoConCategoria && categorias.length > 0 ? (
                  <Chips
                    accessibilityLabel="Categoría"
                    value={categoriaId}
                    onChange={setCategoriaId}
                    options={[{ value: TODAS, label: 'Todas las categorías' }, ...categorias.map((c) => ({ value: c.id, label: c.nombre }))]}
                  />
                ) : null}
                </>
              ) : null}
              {cuentas.length > 1 || (tipoConCategoria && categorias.length > 0) ? (
                <Pressable
                  accessibilityRole="button"
                  accessibilityState={{ expanded: verMasFiltros }}
                  onPress={() => {
                    // Plegar también limpia: no deben quedar filtros activos ocultos.
                    if (verMasFiltros) {
                      setCuentaId(TODAS)
                      setCategoriaId(TODAS)
                    }
                    setMasFiltros(!verMasFiltros)
                  }}
                  style={styles.masFiltros}
                >
                  <SlidersHorizontal size={16} color={theme.colors.actionText} strokeWidth={2} />
                  <Text variant="label" tone="brand">
                    {verMasFiltros
                      ? filtroExtra
                        ? 'Quitar filtro de cuenta o categoría'
                        : 'Menos filtros'
                      : 'Filtrar por cuenta o categoría'}
                  </Text>
                </Pressable>
              ) : null}
            </View>

            {movimientos.length > 0 ? (
              <Card style={styles.resumen}>
                <Total etiqueta="Entradas" valor={resumen.entradas} kind="income" />
                <Total etiqueta="Salidas" valor={resumen.salidas} kind="expense" />
                <Total etiqueta="Neto" valor={resumen.neto} kind="neutral" />
              </Card>
            ) : null}
          </View>
        }
        renderItem={({ item: seccion, index: indiceSeccion }) => (
          <View style={{ marginTop: theme.space.lg }}>
            <Text variant="caption" tone="muted" heading={2} style={{ marginBottom: theme.space.sm }}>
              {seccion.titulo}
            </Text>
            <Card padded={false} style={{ paddingHorizontal: theme.space.lg }}>
              {seccion.data.map((m, i) => (
                // Las filas se acomodan con spring al dar de alta o baja; solo las de las dos primeras
                // secciones entran con fundido, para no animar lo que aparece al desplazarse.
                <FilaAnimada key={m.id} indice={i} entrar={indiceSeccion < 2}>
                  {/* Los abonos de deuda (pago_id) son de solo lectura: no se deslizan. */}
                  <FilaDeslizable
                    alDeslizarIzquierda={m.pago_id ? undefined : { etiqueta: 'Eliminar', icono: Trash, alEjecutar: () => eliminar(m) }}
                    alDeslizarDerecha={
                      m.pago_id
                        ? undefined
                        : { etiqueta: 'Editar', icono: Pencil, tono: 'marca', alEjecutar: () => router.push(`/movimientos/${m.id}`) }
                    }
                  >
                    <FilaMovimiento
                      mov={m}
                      cuentaFiltro={cuentaFiltro}
                      divider={i < seccion.data.length - 1}
                      onPress={() => router.push(`/movimientos/${m.id}`)}
                    />
                  </FilaDeslizable>
                </FilaAnimada>
              ))}
            </Card>
          </View>
        )}
        ListEmptyComponent={
          cargando ? (
            <CargandoLista filas={5} etiqueta="Cargando movimientos" />
          ) : (
            <View style={styles.emptyWrap}>
              <EmptyState
                icon={ReceiptText}
                title={hayFiltros ? 'Nada con estos filtros' : 'Sin movimientos todavía'}
                hint={
                  hayFiltros
                    ? 'Prueba con otro periodo o quita el filtro de cuenta o tipo.'
                    : 'Registra tu primer gasto, ingreso o transferencia y aparecerá aquí.'
                }
                action={<Button label="Registrar movimiento" onPress={() => router.push('/movimientos/nuevo')} />}
              />
            </View>
          )
        }
      />
    </Screen>
  )
}

function Total({ etiqueta, valor, kind }: { etiqueta: string; valor: string; kind: AmountKind }) {
  return (
    <View style={styles.total}>
      <Text variant="caption" tone="muted">
        {etiqueta}
      </Text>
      <Amount value={valor} kind={kind} adjustsFontSizeToFit minimumFontScale={0.7} animado />
    </View>
  )
}

function FilaMovimiento({
  mov,
  cuentaFiltro,
  divider,
  onPress,
}: {
  mov: MovimientoListado
  cuentaFiltro: string | null
  divider: boolean
  onPress: () => void
}) {
  const theme = useTheme()
  const signo = signoMovimiento(mov, cuentaFiltro)
  const esTransferencia = mov.tipo === 'transferencia'

  const titulo = esTransferencia
    ? 'Transferencia'
    : (mov.categoria_nombre ?? (mov.tipo === 'ingreso' ? 'Ingreso' : 'Gasto'))
  const detalle = esTransferencia
    ? `${mov.cuenta_nombre ?? 'Cuenta eliminada'} → ${mov.cuenta_destino_nombre ?? 'Cuenta eliminada'}`
    : [mov.cuenta_nombre ?? 'Cuenta eliminada', mov.nota].filter(Boolean).join(' · ')
  const kind: AmountKind = signo === 1 ? 'income' : signo === -1 ? 'expense' : 'transfer'
  const signoTexto = signo === 1 ? 'Ingreso' : signo === -1 ? 'Egreso' : 'Transferencia'
  const montoTexto = formatCOP(mov.monto, mov.currency)

  return (
    <ListRow
      divider={divider}
      onPress={onPress}
      accessibilityLabel={`${titulo}. ${detalle}. ${signoTexto} ${montoTexto}${mov.pago_id ? '. Abono de deuda, solo lectura' : ''}`}
      leading={
        esTransferencia ? (
          <IconBadge icon={ArrowLeftRight} color={theme.colors.textMuted} />
        ) : (
          <CategoriaIcon icono={mov.categoria_icono} color={mov.categoria_color} />
        )
      }
      title={titulo}
      subtitle={detalle}
      trailing={
        <Amount
          value={mov.monto}
          currency={mov.currency}
          kind={kind}
          variant="bodyLg"
          style={{ fontFamily: theme.typography.fonts.semibold }}
        />
      }
    />
  )
}

interface SeccionDia {
  clave: string
  titulo: string
  data: MovimientoListado[]
}

const FORMATO_LARGO = new Intl.DateTimeFormat('es-CO', { weekday: 'long', day: 'numeric', month: 'long' })
const FORMATO_LARGO_ANIO = new Intl.DateTimeFormat('es-CO', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})

/** «Hoy», «Ayer» o fecha natural: «lunes 27 de octubre». */
function tituloDia(fecha: Date): string {
  const corto = etiquetaDia(fecha)
  if (corto === 'Hoy' || corto === 'Ayer') return corto
  const formato = fecha.getFullYear() === new Date().getFullYear() ? FORMATO_LARGO : FORMATO_LARGO_ANIO
  return formato.format(fecha).replace(',', '')
}

/** La lista ya viene ordenada por fecha desc: basta cortar cuando cambia el día local. */
function agruparPorDia(movs: MovimientoListado[]): SeccionDia[] {
  const secciones: SeccionDia[] = []
  let claveActual = ''
  for (const m of movs) {
    const fecha = parseFecha(m.fecha)
    const clave = claveDia(fecha)
    if (clave !== claveActual) {
      secciones.push({ clave, titulo: tituloDia(fecha), data: [] })
      claveActual = clave
    }
    secciones[secciones.length - 1]!.data.push(m)
  }
  return secciones
}

const styles = StyleSheet.create({
  masFiltros: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: layout.minTouchTarget, alignSelf: 'flex-start' },
  resumen: { flexDirection: 'row', gap: 12 },
  total: { flex: 1, gap: 2 },
  emptyWrap: { minHeight: component.vacio.minHeightCompacto, flexDirection: 'row' },
})
