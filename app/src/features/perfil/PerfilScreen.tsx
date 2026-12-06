import { useQuery, usePowerSync } from '@powersync/react-native'
import { useFocusEffect, useRouter } from 'expo-router'
import { useCallback, useRef, useState } from 'react'
import { BackHandler, Image, Platform, View } from 'react-native'
import LogOut from 'lucide-react-native/icons/log-out'

import { Button } from '@/components/Button'
import { Card } from '@/components/Card'
import { confirmar } from '@/components/DialogoConfirmacion'
import { Text } from '@/components/Text'
import { Field } from '@/components/Field'
import { Interruptor } from '@/components/Interruptor'
import { Screen } from '@/components/Screen'
import { useAuth } from '@/lib/auth/AuthProvider'
import { haptics } from '@/lib/haptics'
import { usePreferencia } from '@/lib/preferencias'
import { colorDinamicoDisponible, useTheme } from '@/theme'

import { guardarPerfil } from './perfilRepo'
import { showAlert } from '@/lib/ui/alert'
import { mensajeError } from '@/lib/ui/mensajeError'
import { hayCambios } from '@/lib/ui/cambios'

interface PerfilRow {
  id: string
  nombre: string
  apellido: string
  username: string
  foto_url: string | null
  descripcion: string | null
  ocupacion: string | null
}

export function PerfilScreen() {
  const theme = useTheme()
  const { session, signOut } = useAuth()
  const { data, isLoading } = useQuery<PerfilRow>(
    `SELECT id, nombre, apellido, username, foto_url, descripcion, ocupacion
     FROM perfil WHERE id = ? AND deleted_at IS NULL LIMIT 1`,
    [session?.user.id ?? ''],
  )
  const perfil = data[0]

  return (
    <Screen title="Perfil" scroll tabBar>
      {isLoading ? <Text tone="muted">Cargando perfil…</Text> : null}
      {!isLoading && !perfil ? (
        <Text tone="muted">Aún no encontramos tu perfil. Completa el registro inicial.</Text>
      ) : null}
      {perfil ? <PerfilEditor key={perfil.id} perfil={perfil} /> : null}
      <Apariencia />
      <Respuesta />
      <Movimiento />
      <View style={{ marginTop: theme.space.xl }}>
        <Button
          label="Cerrar sesión"
          variant="secondary"
          icon={LogOut}
          onPress={() =>
            confirmar({
              titulo: 'Cerrar sesión',
              mensaje: 'Tus datos siguen guardados y sincronizados. Para volver a entrar necesitarás tu correo y contraseña.',
              etiquetaConfirmar: 'Cerrar sesión',
              alConfirmar: () => {
                signOut().catch((e) => showAlert('No se pudo cerrar sesión', mensajeError(e, { accion: 'cerrar la sesión' })))
              },
            })
          }
        />
      </View>
    </Screen>
  )
}

/** Ajustes de apariencia. El color dinámico solo existe en Android 12+; en el resto no se muestra. */
function Apariencia() {
  const theme = useTheme()
  const [colorDinamico, setColorDinamico] = usePreferencia('colorDinamico')
  if (!colorDinamicoDisponible()) return null
  return (
    <FilaAjuste
      titulo="Color dinámico del sistema"
      descripcion="Usa los colores de tu fondo de pantalla en superficies y acentos. Los colores de ingresos, gastos y deudas no cambian."
      valor={colorDinamico}
      onChange={setColorDinamico}
      margen={theme.space.xl}
    />
  )
}

/** Ajustes de respuesta háptica. Solo en Android/iOS: la web no vibra. */
function Respuesta() {
  const theme = useTheme()
  const [vibracion, setVibracion] = usePreferencia('vibracion')
  if (Platform.OS === 'web') return null
  return (
    <FilaAjuste
      titulo="Vibración"
      descripcion="Respuesta háptica al guardar, elegir opciones y cambiar de pestaña."
      valor={vibracion}
      onChange={(valor) => {
        setVibracion(valor)
        // Al apagar no se vibra; al encender, la preferencia ya está activa.
        if (valor) haptics.interruptor(true)
      }}
      margen={theme.space.xl}
    />
  )
}

/** Ajuste de movimiento: se suma a «Quitar animaciones» del sistema y rige también en web. */
function Movimiento() {
  const theme = useTheme()
  const [reducir, setReducir] = usePreferencia('reducirAnimaciones')
  return (
    <FilaAjuste
      titulo="Reducir animaciones"
      descripcion="Solo fundidos suaves: sin desplazamientos, zoom ni rebotes."
      valor={reducir}
      onChange={setReducir}
      margen={theme.space.xl}
    />
  )
}

function FilaAjuste({
  titulo,
  descripcion,
  valor,
  onChange,
  margen,
}: {
  titulo: string
  descripcion: string
  valor: boolean
  onChange: (valor: boolean) => void
  margen: number
}) {
  const theme = useTheme()
  return (
    <View style={{ marginTop: margen }}>
      <Card>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: theme.space.md, minHeight: theme.component.listRow.minHeight }}>
          <View style={{ flex: 1 }}>
            <Text variant="bodyLg" style={{ fontFamily: theme.typography.fonts.medium }}>
              {titulo}
            </Text>
            <Text variant="caption" tone="muted">
              {descripcion}
            </Text>
          </View>
          <Interruptor accessibilityLabel={titulo} value={valor} onValueChange={onChange} />
        </View>
      </Card>
    </View>
  )
}

function PerfilEditor({ perfil }: { perfil: PerfilRow }) {
  const db = usePowerSync()
  const theme = useTheme()
  const submitting = useRef(false)
  const [nombre, setNombre] = useState<string | null>(null)
  const [apellido, setApellido] = useState<string | null>(null)
  const [username, setUsername] = useState<string | null>(null)
  const [fotoUrl, setFotoUrl] = useState<string | null>(null)
  const [descripcion, setDescripcion] = useState<string | null>(null)
  const [ocupacion, setOcupacion] = useState<string | null>(null)
  const [fotoFallida, setFotoFallida] = useState<string | null>(null)
  const [guardando, setGuardando] = useState(false)
  const foto = perfil.foto_url?.startsWith('https://') ? perfil.foto_url : null
  const router = useRouter()
  const sucio = hayCambios(
    {
      nombre: nombre ?? perfil.nombre,
      apellido: apellido ?? perfil.apellido,
      username: username ?? perfil.username,
      foto: fotoUrl ?? perfil.foto_url,
      descripcion: descripcion ?? perfil.descripcion,
      ocupacion: ocupacion ?? perfil.ocupacion,
    },
    {
      nombre: perfil.nombre,
      apellido: perfil.apellido,
      username: perfil.username,
      foto: perfil.foto_url,
      descripcion: perfil.descripcion,
      ocupacion: perfil.ocupacion,
    },
  )

  // Perfil es una pestaña: no hay `beforeRemove`. Con cambios sin guardar, el botón/gesto
  // atrás de Android pide confirmar. Cambiar de pestaña con la barra no se intercepta.
  useFocusEffect(
    useCallback(() => {
      if (!sucio) return undefined
      const sub = BackHandler.addEventListener('hardwareBackPress', () => {
        confirmar({
          titulo: '¿Descartar cambios?',
          mensaje: 'Si sales ahora, perderás lo que escribiste.',
          etiquetaConfirmar: 'Descartar',
          etiquetaCancelar: 'Seguir editando',
          alConfirmar: () => {
            setNombre(null)
            setApellido(null)
            setUsername(null)
            setFotoUrl(null)
            setDescripcion(null)
            setOcupacion(null)
            router.back()
          },
        })
        return true
      })
      return () => sub.remove()
    }, [sucio, router]),
  )

  async function guardar() {
    if (submitting.current) return
    submitting.current = true
    setGuardando(true)
    try {
      await guardarPerfil(db, perfil.id, {
        nombre: nombre ?? perfil.nombre,
        apellido: apellido ?? perfil.apellido,
        username: username ?? perfil.username,
        foto_url: fotoUrl ?? perfil.foto_url,
        descripcion: descripcion ?? perfil.descripcion,
        ocupacion: ocupacion ?? perfil.ocupacion,
      })
      haptics.confirmar()
      showAlert('Perfil actualizado', 'Tus cambios se sincronizarán cuando tengas conexión.')
    } catch (error) {
      haptics.error()
      showAlert('No se pudo actualizar', mensajeError(error, { accion: 'actualizar tu perfil' }))
    } finally {
      submitting.current = false
      setGuardando(false)
    }
  }

  const iniciales = `${perfil.nombre.slice(0, 1)}${perfil.apellido.slice(0, 1)}`.toUpperCase()

  return (
    <>
      <View style={{ alignItems: 'center', marginBottom: theme.space['2xl'] }}>
        {foto && foto !== fotoFallida ? (
          <Image
            source={{ uri: foto }}
            accessibilityLabel="Tu foto de perfil"
            style={{ width: theme.component.avatar.size, height: theme.component.avatar.size, borderRadius: theme.radius.full }}
            onError={() => setFotoFallida(foto)}
          />
        ) : (
          <View
            accessibilityLabel="Perfil sin foto disponible"
            style={{
              width: theme.component.avatar.size,
              height: theme.component.avatar.size,
              borderRadius: theme.radius.full,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: theme.colors.brandSoft,
            }}
          >
            <Text variant="h1" tone="brand">
              {iniciales}
            </Text>
          </View>
        )}
        <Text variant="h2" style={{ marginTop: theme.space.lg }} numberOfLines={1}>
          {`${perfil.nombre} ${perfil.apellido}`.trim()}
        </Text>
        <Text tone="muted" style={{ marginTop: 2 }} numberOfLines={1}>
          @{perfil.username}
        </Text>
      </View>
      <Card>
        <Field label="Nombre" value={nombre ?? perfil.nombre} onChangeText={setNombre} autoCapitalize="words" maxLength={80} editable={!guardando} />
        <Field label="Apellido" value={apellido ?? perfil.apellido} onChangeText={setApellido} autoCapitalize="words" maxLength={80} editable={!guardando} />
        <Field label="Nombre de usuario" value={username ?? perfil.username} onChangeText={setUsername} autoCapitalize="none" autoCorrect={false} maxLength={24} editable={!guardando} />
        <Field label="URL de foto (opcional)" value={fotoUrl ?? perfil.foto_url ?? ''} onChangeText={setFotoUrl} autoCapitalize="none" autoCorrect={false} keyboardType="url" placeholder="https://…" maxLength={2048} editable={!guardando} />
        <Text variant="caption" tone="muted" style={{ marginBottom: theme.space.lg }}>
          Usa un enlace HTTPS a una imagen. Deja el campo vacío para quitar la foto.
        </Text>
        <Field label="Ocupación (opcional)" value={ocupacion ?? perfil.ocupacion ?? ''} onChangeText={setOcupacion} maxLength={100} editable={!guardando} />
        <Field label="Descripción (opcional)" value={descripcion ?? perfil.descripcion ?? ''} onChangeText={setDescripcion} multiline maxLength={500} editable={!guardando} />
        <Button label="Guardar cambios" onPress={guardar} loading={guardando} />
      </Card>
    </>
  )
}
