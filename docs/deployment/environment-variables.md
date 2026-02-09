# Configuracion de variables de entorno (.env)

Copia y pega estas variables en la seccion de **Environment Variables** de cada aplicacion en Coolify.

## Raiz del monorepo (.env)

Estas variables se usan para Docker, scripts y configuracion global.

### Base de datos

```env
DB_USER=postgres
DB_PASSWORD=aura_password
DB_NAME=aura_db
DATABASE_URL="postgresql://postgres:aura_password@localhost:5432/aura_db?schema=public"
```

### Redis

```env
REDIS_PASSWORD=aura_redis_secret
REDIS_URL="redis://:aura_redis_secret@localhost:6379"
```

### Auth y raiz

```env
GOOGLE_CLIENT_ID=your_google_client_id
GOOGLE_CLIENT_SECRET=your_google_client_secret
JWT_SECRET=your_jwt_secret
ROOT_EMAIL=your_admin_email@gmail.com
ROOT_LANG=ES
```

### API (global)

```env
API_PORT=3000
PUBLIC_API_URL=http://localhost:3000
```

### Cloudflare (opcional)

```env
CLOUDFLARE_TUNNEL_TOKEN=your_token
```

## API (Aura Gateway)

### Conexion a DB (usa el nombre del servicio de Coolify)

```env
DATABASE_URL="postgresql://postgres:tu_password_aqui@postgresql:5432/aura?schema=public"
```

### Cache

```env
REDIS_URL="redis://:tu_password_redis@redis:6379"
```

### Seguridad y app

```env
PORT=3000
NODE_ENV="production"
JWT_SECRET="your_jwt_secret_here"
ROOT_EMAIL="admin@gmail.com"
ROOT_LANG="ES"
```

### Providers (añade los que uses)

```env
ANTHROPIC_API_KEY="tu_key"
OPENAI_API_KEY="tu_key"
GEMINI_API_KEY="tu_key"
```

## Dashboard (Astro)

### Endpoint del API (URL publica accesible por el cliente)

```env
PUBLIC_API_URL="https://api.tudominio.com"
INTERNAL_API_URL="http://api:3000"
```

### Configuracion de servidor

```env
PORT=3000
HOST=0.0.0.0
```

### Auth (si usas Google OAuth en el dashboard)

```env
GOOGLE_CLIENT_ID="tu_id"
GOOGLE_CLIENT_SECRET="tu_secret"
```
