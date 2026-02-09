# Google OAuth 2.0 Configuration Guide

To enable Google login in Aura-Free-Gateway, follow these steps:

## 1. Google Cloud Console Setup
1. Go to the [Google Cloud Console](https://console.cloud.google.com/).
2. Create a new project or select an existing one.
3. Navigate to **APIs & Services > OAuth consent screen**.
4. Select **External** (unless you are using a workspace) and click **Create**.
5. Fill in the required app information (name, support email, etc.).
6. In **Scopes**, add `.../auth/userinfo.email` and `.../auth/userinfo.profile`.

## 2. Create Credentials
1. Navigate to **APIs & Services > Credentials**.
2. Click **Create Credentials > OAuth client ID**.
3. Select **Web application** as the application type.
4. Add **Authorized JavaScript origins**:
   - `http://localhost:4321` (Dashboard)
   - `http://localhost:3000` (API)
5. Add **Authorized redirect URIs**:
   - `http://localhost:4321/api/auth/google/callback`
6. Click **Create** and copy your **Client ID** and **Client Secret**.

## 3. Environment Variables
Update your `.env` file with the obtained values:
```env
GOOGLE_CLIENT_ID=your_client_id
GOOGLE_CLIENT_SECRET=your_client_secret
```

## 4. Whitelist de acceso
Solo se aceptan usuarios con correo `@gmail.com`.
