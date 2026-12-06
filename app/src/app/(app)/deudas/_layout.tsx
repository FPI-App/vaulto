import { Stack } from 'expo-router'

// Stack de la lista (tab). Crear/editar/detalle viven en el grupo raíz (modales).
export default function SeccionLayout() {
  return <Stack screenOptions={{ headerShown: false }} />
}
