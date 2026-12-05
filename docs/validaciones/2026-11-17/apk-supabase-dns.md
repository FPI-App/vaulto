# Diagnóstico de conectividad del APK

## Confirmado

- Usuario reporta `java.net.UnknownHostException` para `pqxvttkyevbkfdhmcmxu.supabase.co` al usar el APK.
- Consultas propias DNS A directas a `1.1.1.1` y `8.8.8.8`: `ENOTFOUND`.
- DNS sobre HTTPS en Google y Cloudflare: ambos `Status: 3` (NXDOMAIN), sin registros A. El fallo no se limita al DNS del teléfono.
- El navegador de Orca abrió el panel de ese proyecto y fue redirigido al inicio de sesión. No hay sesión disponible en ese navegador para inspeccionar el estado del proyecto.
- No se modificaron datos, configuración EAS/Supabase ni código de producto durante el diagnóstico.

## Desconocido

Si el proyecto está pausado, eliminado o si el endpoint vigente es distinto. NXDOMAIN por sí solo no permite distinguirlos. No se atribuye el fallo a las correcciones de autenticación ni se declara que el proyecto está pausado sin observarlo.

## Próximo paso

El usuario debe iniciar sesión en https://supabase.com/dashboard/project/pqxvttkyevbkfdhmcmxu para permitir comprobar el estado. Si está pausado, reanudar el proyecto y repetir DNS y salud de Auth sin credenciales antes de pedir reintento en el APK. Si el endpoint es distinto, verificar proyecto/configuración y preparar un nuevo build con autorización del destino de subida ya acotada al proyecto EAS.

Comprobación reproducible sin credenciales: `node --use-system-ca .cache/orchestration/check-supabase-dns.cjs`. Exit 1 si alguno de los dos resolvers no devuelve IPv4; exit 0 cuando ambos resuelven.
