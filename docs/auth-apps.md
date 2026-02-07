# 🔐 Application Authentication

Aura-Free-Gateway supports authentication for external applications (e.g., chatbots, mobile apps, or other services) via a `clientId` and `clientSecret` flow. This allows these applications to obtain a JWT token to interact with the Chat API safely.

## 1. Credentials Generation

Admin users can create new applications through the **Applications** section in the Dashboard.
When an application is created, the system generates:
- **Client ID**: A unique identifier for the application.
- **Client Secret**: A private key used to authenticate the application. **Keep this secret!**

## 2. Obtaining a JWT Token

Applications must exchange their credentials for a JWT token by making a POST request to the `/auth/app` endpoint.

### Endpoint: `POST /auth/app`

**Request Body:**
```json
{
  "clientId": "your-client-id",
  "clientSecret": "your-client-secret"
}
```

**Response:**
```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "expires_in": 3600
}
```

## 3. Using the Token

Once you have the token, you must include it in the `Authorization` header as a Bearer token for all requests to the Chat API.

### Chat Endpoint: `POST /api/v1/chat`

**Headers:**
```http
Authorization: Bearer your-jwt-token
Content-Type: application/json
```

**Body (Multi-turn):**
```json
{
  "messages": [
    { "role": "system", "content": "You are a helpful assistant." },
    { "role": "user", "content": "Hello!" }
  ]
}
```

## 4. Security Considerations

- **Secret Rotation**: You can rotate the Client Secret at any time from the Dashboard if it's compromised.
- **Inactivation**: You can set an application to `INACTIVE` to immediately revoke its access.
- **Token Expiration**: The tokens generated for applications typically expire in 1 hour. Your application should handle re-authentication when a token expires.
