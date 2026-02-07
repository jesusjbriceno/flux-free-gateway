# 🔐 Autenticación de Aplicaciones

Aura-Free-Gateway soporta la autenticación para aplicaciones externas (ej. chatbots, apps móviles u otros servicios) mediante un flujo de `clientId` y `clientSecret`. Esto permite que dichas aplicaciones obtengan un token JWT para interactuar con la API de Chat de forma segura.

## 1. Generación de Credenciales

Los administradores pueden crear nuevas aplicaciones a través de la sección **Aplicaciones** en el Dashboard.
Cuando se crea una aplicación, el sistema genera:
- **Client ID**: Un identificador único para la aplicación.
- **Client Secret**: Una clave privada utilizada para autenticar la aplicación. **¡Mantenla en secreto!**

## 2. Obtención de un Token JWT

Las aplicaciones deben intercambiar sus credenciales por un token JWT realizando una solicitud POST al endpoint `/auth/app`.

### Endpoint: `POST /auth/app`

**Cuerpo de la Solicitud (JSON):**
```json
{
  "clientId": "tu-client-id",
  "clientSecret": "tu-client-secret"
}
```

**Respuesta:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_in": 3600
}
```

## 3. Uso del Token

Una vez obtenido el token, debes incluirlo en la cabecera `Authorization` como un Bearer token para todas las solicitudes a la API de Chat.

### Chat Endpoint: `POST /api/v1/chat`

**Cabeceras:**
```http
Authorization: Bearer tu-jwt-token
Content-Type: application/json
```

**Cuerpo (Multi-turno):**
```json
{
  "messages": [
    { "role": "system", "content": "Eres un asistente servicial." },
    { "role": "user", "content": "¡Hola!" }
  ]
}
```

## 4. Consideraciones de Seguridad

- **Rotación de Secretos**: Puedes rotar el Client Secret en cualquier momento desde el Dashboard si se ve comprometido.
- **Inactivación**: Puedes marcar una aplicación como `INACTIVE` para revocar inmediatamente su acceso.
- **Expiración de Tokens**: Los tokens generados para aplicaciones suelen expirar en 1 hora. Tu aplicación debe gestionar la re-autenticación cuando un token expire.
