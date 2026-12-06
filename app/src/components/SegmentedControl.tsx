import { Pressable, StyleSheet, View } from 'react-native'

import { haptics } from '@/lib/haptics'
import { useTheme } from '@/theme'
import { Text } from './Text'

export interface OpcionSegmento<T extends string> {
  value: T
  label: string
}

/** Control segmentado (2-3 opciones). Reutilizable: tipo de cuenta, de movimiento, etc. */
export function SegmentedControl<T extends string>({
  options,
  value,
  onChange,
}: {
  options: OpcionSegmento<T>[]
  value: T
  onChange: (value: T) => void
}) {
  const theme = useTheme()
  return (
    <View
      accessibilityRole="tablist"
      style={[
        styles.row,
        {
          backgroundColor: theme.colors.surface2,
          borderRadius: theme.radius.md,
          gap: theme.component.segmented.gap,
          padding: theme.component.segmented.padding,
        },
      ]}
    >
      {options.map((opt) => {
        const active = opt.value === value
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => {
              if (!active) haptics.seleccion()
              onChange(opt.value)
            }}
            style={[
              styles.seg,
              {
                borderRadius: theme.radius.sm,
                minHeight: theme.component.segmented.minHeight,
                backgroundColor: active ? theme.colors.surface : 'transparent',
              },
            ]}
          >
            <Text
              variant="label"
              tone={active ? 'default' : 'muted'}
              style={active && { fontFamily: theme.typography.fonts.semibold }}
            >
              {opt.label}
            </Text>
          </Pressable>
        )
      })}
    </View>
  )
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row' },
  seg: { flex: 1, alignItems: 'center', justifyContent: 'center' },
})
