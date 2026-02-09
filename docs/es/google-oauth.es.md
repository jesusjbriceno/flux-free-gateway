# Guía de Configuración de Google OAuth 2.0

Para habilitar el inicio de sesión con Google en Aura-Free-Gateway, sigue estos pasos:

## 1. Configuración en Google Cloud Console
1. Accede a [Google Cloud Console](https://console.cloud.google.com/).
2. Crea un nuevo proyecto o selecciona uno existente.
3. Navega a **APIs y servicios > Pantalla de consentimiento de OAuth**.
4. Selecciona **Externo** (a menos que uses un entorno de organización) y haz clic en **Crear**.
5. Completa la información obligatoria de la aplicación (nombre, correo de soporte, etc.).
6. En **Permisos (Scopes)**, añade: `openid`, `.../auth/userinfo.email` y `.../auth/userinfo.profile`.

## 2. Creación de Credenciales
1. Navega a **APIs y servicios > Credenciales**.
2. Haz clic en **Crear credenciales > ID de cliente de OAuth**.
3. Selecciona **Aplicación web** como tipo de aplicación.
4. Añade **Orígenes de JavaScript autorizados**:
   - `http://localhost:4321` (Dashboard)
   - `http://localhost:3000` (API)
5. Añade **URIs de redireccionamiento autorizados**:
   - `http://localhost:3000/auth/google/callback`
6. Haz clic en **Crear** y copia tu **ID de cliente** y **Secreto de cliente**.

## 3. Variables de Entorno
Actualiza tu archivo `.env` con los valores obtenidos:
```env
GOOGLE_CLIENT_ID=tu_id_de_cliente
GOOGLE_CLIENT_SECRET=tu_secreto_de_cliente
```

## 4. Lista blanca de acceso
Solo se aceptan usuarios con correo `@gmail.com`.
