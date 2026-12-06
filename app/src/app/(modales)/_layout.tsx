import { Stack } from 'expo-router'

// El grupo se presenta como modal en el Stack raíz (app/_layout.tsx).
// Formularios y detalles de nivel raíz. Viven FUERA del stack de cada pestaña a
// propósito: si se abrían con push dentro de «movimientos/», al no existir ahí
// la ruta `index` previa el stack quedaba con una sola pantalla, `back()` no la
// sacaba (cambiaba de pestaña) y el formulario reaparecía al volver a esa pestaña.
// Aquí «cerrar» siempre es un pop real y el estado del formulario se descarta.
export default function ModalesLayout() {
  return (
    <Stack screenOptions={{ headerShown: false }}>
      <Stack.Screen name="movimientos/nuevo" />
      <Stack.Screen name="movimientos/[id]" />
      <Stack.Screen name="cuentas/nueva" />
      <Stack.Screen name="cuentas/[id]" />
      <Stack.Screen name="categorias/nueva" />
      <Stack.Screen name="categorias/[id]" />
      <Stack.Screen name="deudas/nueva" />
      <Stack.Screen name="deudas/[id]" />
    </Stack>
  )
}
