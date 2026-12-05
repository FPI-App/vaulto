# Instalar y actualizar el APK de Vaulto

Vaulto se distribuye como APK propio (sin Google Play). Esta guía cubre la instalación en un teléfono Android y las actualizaciones posteriores.

## Generar el APK

Desde `app/`, con sesión de EAS iniciada:

```bash
npx eas-cli build -p android --profile preview
```

El perfil `preview` produce un APK release firmado con la llave guardada en EAS. Usa siempre esa misma llave: Android solo acepta actualizaciones firmadas con la misma firma.

## Versionado

Antes de cada build que vayas a instalar encima de uno anterior:

1. Sube `expo.android.versionCode` en `app/app.json` en 1 (es obligatorio que crezca).
2. Ajusta `expo.version` (versión visible, p. ej. `0.1.0` → `0.2.0`).

`eas.json` usa `appVersionSource: local`, así que la versión sale de `app.json`.

## Instalar

- **Por cable:** `adb install vaulto.apk`.
- **Desde el teléfono:** descarga el APK desde el enlace de EAS y ábrelo; Android pedirá permitir «instalar apps desconocidas» para el navegador o el gestor de archivos.

## Actualizar sin perder datos

- Instala el APK nuevo **encima** del anterior (`adb install -r vaulto.apk` o abriéndolo desde el teléfono).
- **No desinstales** la app antes de actualizar: desinstalar borra la base local cifrada y la llave en el almacén seguro, junto con cualquier cambio que aún no se haya sincronizado.
- Antes de actualizar, abre la app con conexión y comprueba que no haya avisos de subida pendiente.

## Si la instalación falla

- `INSTALL_FAILED_UPDATE_INCOMPATIBLE`: la firma no coincide (APK de otro perfil o de otra llave). No desinstales sin sincronizar antes.
- `INSTALL_FAILED_VERSION_DOWNGRADE`: el `versionCode` nuevo es menor que el instalado.
