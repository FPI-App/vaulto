// Formulario de crear/editar categoría. Igual que FormularioCuenta: no sabe de
// navegación ni de DB, entrega `DatosCategoria` validados vía onSubmit.
import { useEffect, useState } from 'react'
import Check from 'lucide-react-native/icons/check'
import { Pressable, ScrollView, StyleSheet, View } from 'react-native'
import {
  COLORES_CATEGORIA,
  COLORES_CATEGORIA_LEGADO,
  ICONOS_CATEGORIA,
  type IconoCategoria,
  type TipoCategoria,
} from '@vaulto/shared'

import { Button } from '@/components/Button'
import { CategoriaIcon } from '@/components/CategoriaIcon'
import { Field } from '@/components/Field'
import { SegmentedControl } from '@/components/SegmentedControl'
import { Text } from '@/components/Text'
import { onBrand, useTheme } from '@/theme'

import type { DatosCategoria } from './data/categoriasRepo'
import { hayCambios } from '@/lib/ui/cambios'
import { haptics } from '@/lib/haptics'
import { showAlert } from '@/lib/ui/alert'

const NOMBRE_ICONO: Record<IconoCategoria, string> = {
  'shopping-cart': 'Carrito',
  house: 'Casa',
  zap: 'Energía',
  bus: 'Bus',
  car: 'Carro',
  utensils: 'Cubiertos',
  'heart-pulse': 'Salud',
  film: 'Cine',
  'graduation-cap': 'Educación',
  shirt: 'Ropa',
  smartphone: 'Celular',
  plane: 'Avión',
  'paw-print': 'Mascotas',
  dumbbell: 'Gimnasio',
  baby: 'Bebé',
  wrench: 'Herramienta',
  receipt: 'Factura',
  gift: 'Regalo',
  briefcase: 'Maletín',
  'hand-coins': 'Monedas',
  'trending-up': 'Inversión',
  'piggy-bank': 'Alcancía',
  banknote: 'Billete',
  ellipsis: 'Otros',
}

const NOMBRE_COLOR: Record<string, string> = {
  '#EA580C': 'Naranja',
  '#A16207': 'Mostaza',
  '#9A5B34': 'Café',
  '#DB2777': 'Rosa',
  '#C026D3': 'Fucsia',
  '#2563EB': 'Azul',
  '#4363D8': 'Índigo',
  '#0284C7': 'Cielo',
  '#78716C': 'Piedra',
  '#64748B': 'Pizarra',
  // Legado: solo se muestra si la categoría editada aún lo tiene.
  '#DC2626': 'Rojo',
  '#B45309': 'Ámbar',
  '#16A34A': 'Verde',
  '#0D9488': 'Verde azulado',
  '#0891B2': 'Cian',
  '#8B5CF6': 'Violeta',
}

export interface ValoresInicialesCategoria {
  nombre?: string
  icono?: IconoCategoria
  color?: string
}

export function FormularioCategoria({
  tipo,
  onCambiarTipo,
  inicial,
  guardando,
  ctaLabel,
  onSubmit,
  onCambios,
}: {
  tipo: TipoCategoria
  /** Solo al crear: una categoría con movimientos no puede cambiar de tipo. */
  onCambiarTipo?: (tipo: TipoCategoria) => void
  inicial?: ValoresInicialesCategoria
  guardando: boolean
  ctaLabel: string
  onSubmit: (datos: DatosCategoria) => void
  /** Avisa si hay cambios sin guardar (para confirmar al descartar). */
  onCambios?: (hay: boolean) => void
}) {
  const theme = useTheme()
  const [nombre, setNombre] = useState(inicial?.nombre ?? '')
  const [icono, setIcono] = useState<IconoCategoria>(inicial?.icono ?? 'ellipsis')
  const [color, setColor] = useState<string>(inicial?.color ?? COLORES_CATEGORIA[5])
  const colores: readonly string[] =
    inicial?.color && (COLORES_CATEGORIA_LEGADO as readonly string[]).includes(inicial.color)
      ? [...COLORES_CATEGORIA, inicial.color]
      : COLORES_CATEGORIA

  const [base] = useState(() => ({ nombre: inicial?.nombre ?? '', icono: inicial?.icono ?? 'ellipsis', color: inicial?.color ?? COLORES_CATEGORIA[5] }))
  const sucio = hayCambios({ nombre, icono, color }, base)
  useEffect(() => {
    onCambios?.(sucio)
    return () => onCambios?.(false)
  }, [sucio, onCambios])

  function submit() {
    const nombreLimpio = nombre.trim()
    if (!nombreLimpio) {
      haptics.error()
      showAlert('Falta el nombre', 'Ponle un nombre a la categoría.')
      return
    }
    onSubmit({ nombre: nombreLimpio, icono, color })
  }

  return (
    <ScrollView
      keyboardShouldPersistTaps="handled"
      contentContainerStyle={{ paddingVertical: theme.space.lg, paddingBottom: theme.space['2xl'] }}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.preview, { marginBottom: theme.space.xl }]}>
        <CategoriaIcon icono={icono} color={color} size={64} />
        <Text
          variant="h3"
          tone={nombre.trim() ? 'default' : 'muted'}
          numberOfLines={1}
          style={{ marginTop: theme.space.md }}
        >
          {nombre.trim() || 'Nueva categoría'}
        </Text>
      </View>

      {onCambiarTipo ? (
        <View style={{ marginBottom: theme.space.lg }}>
          <Text variant="label" tone="muted" style={styles.etiqueta}>
            Tipo
          </Text>
          <SegmentedControl<TipoCategoria>
            value={tipo}
            onChange={onCambiarTipo}
            options={[
              { value: 'egreso', label: 'Gasto' },
              { value: 'ingreso', label: 'Ingreso' },
            ]}
          />
        </View>
      ) : null}

      <Field
        label="Nombre"
        value={nombre}
        onChangeText={setNombre}
        placeholder={tipo === 'egreso' ? 'Ej. Mercado' : 'Ej. Salario'}
        autoCapitalize="sentences"
        maxLength={40}
      />

      <Text variant="label" tone="muted" style={styles.etiqueta}>
        Ícono
      </Text>
      <View style={[styles.grid, { marginBottom: theme.space.lg }]}>
        {ICONOS_CATEGORIA.map((nombreIcono) => {
          const activo = nombreIcono === icono
          return (
            <Pressable
              key={nombreIcono}
              accessibilityRole="button"
              accessibilityLabel={NOMBRE_ICONO[nombreIcono]}
              accessibilityState={{ selected: activo }}
              onPress={() => setIcono(nombreIcono)}
              style={[
                styles.celda,
                {
                  minWidth: theme.layout.minTouchTarget,
                  minHeight: theme.layout.minTouchTarget,
                  borderRadius: theme.radius.sm,
                  borderColor: activo ? color : 'transparent',
                },
              ]}
            >
              <CategoriaIcon icono={nombreIcono} color={activo ? color : theme.colors.textMuted} size={36} />
            </Pressable>
          )
        })}
      </View>

      <Text variant="label" tone="muted" style={styles.etiqueta}>
        Color
      </Text>
      <View style={[styles.grid, { marginBottom: theme.space.xl }]}>
        {colores.map((hex) => {
          const activo = hex === color
          return (
            <Pressable
              key={hex}
              accessibilityRole="button"
              accessibilityLabel={NOMBRE_COLOR[hex]}
              accessibilityState={{ selected: activo }}
              onPress={() => setColor(hex)}
              style={[
                styles.celda,
                {
                  minWidth: theme.layout.minTouchTarget,
                  minHeight: theme.layout.minTouchTarget,
                  borderRadius: theme.radius.full,
                  borderColor: activo ? theme.colors.text : 'transparent',
                },
              ]}
            >
              <View style={[
                  styles.muestra,
                  {
                    width: theme.component.swatch.size,
                    height: theme.component.swatch.size,
                    borderRadius: theme.radius.full,
                    backgroundColor: hex,
                  },
                ]}>
                {activo ? <Check size={theme.component.swatch.check} color={onBrand.text} strokeWidth={3} /> : null}
              </View>
            </Pressable>
          )
        })}
      </View>

      <Button label={ctaLabel} onPress={submit} loading={guardando} />
    </ScrollView>
  )
}

const styles = StyleSheet.create({
  preview: { alignItems: 'center' },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 6 },
  celda: { alignItems: 'center', justifyContent: 'center', borderWidth: 2 },
  muestra: { alignItems: 'center', justifyContent: 'center' },
  etiqueta: { marginBottom: 8 },
})
