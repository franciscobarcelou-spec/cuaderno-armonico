# Cuaderno Armónico — Paquete listo para Antigravity y Firebase Hosting

Este paquete ZIP contiene el código fuente completo de tu aplicación web instalable (PWA) **Cuaderno Armónico**, ya configurado para publicarse en **Firebase Hosting** con tu proyecto `gen-lang-client-0632752006`, junto con un respaldo de tus creaciones (0 canciones y 1 ritmos de batería en `datos-cuaderno.json`).

## Cómo alojarlo en Firebase Hosting desde Antigravity

1. **Descomprime** este archivo `.zip` en tu espacio de trabajo en Antigravity (o descárgalo desde tu Google Drive).
2. Instala las dependencias del proyecto:
   ```bash
   npm install
   ```
3. Genera la versión de producción (carpeta `dist/`):
   ```bash
   npm run build
   ```
4. **Inicia sesión en Firebase CLI** (solo la primera vez):
   ```bash
   npx firebase-tools login
   ```
5. **Publica en Firebase Hosting**:
   ```bash
   npx firebase-tools deploy --only hosting
   ```

Al finalizar, Firebase publicará tu aplicación con HTTPS automático en:
- `https://gen-lang-client-0632752006.web.app`
- `https://gen-lang-client-0632752006.firebaseapp.com`

Como ambos dominios pertenecen a tu mismo proyecto de Firebase, tanto la instalación como aplicación (PWA) como la conexión con Google Drive funcionarán integrados en el mismo proyecto.

## Restaurar tus canciones y ritmos
Dentro de la aplicación ya publicada, abre la última sección **Exportar** y usa **Importar respaldo JSON** seleccionando el archivo `datos-cuaderno.json` incluido en este ZIP.
