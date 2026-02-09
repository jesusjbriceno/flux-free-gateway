# Plan de despliegue: Ecosistema Aura (API + Dashboard)

Este documento detalla la estrategia para desplegar una arquitectura de alto rendimiento con Coolify, Nixpacks y Bun en un VPS KVM.

## 1) Fase de infraestructura (Proyecto: "Servicios Comunes")

En Coolify, crea un nuevo proyecto llamado Infraestructura o Servicios Comunes. Esto aislará las bases de datos para que puedan ser consumidas por múltiples aplicaciones.

### A. PostgreSQL

- Configuración: desplegar desde el panel de Services -> PostgreSQL.
- Persistencia: asegurar que los volúmenes Docker estén configurados (Coolify lo hace por defecto).
- DNS interno: anota la URL interna (ej: `postgres:5432`) para evitar latencia de red externa.

### B. Redis

- Configuración: desplegar Redis desde la galería de servicios.
- Seguridad: configurar una `REDIS_PASSWORD` robusta.

## 2) Fase de aplicaciones (Proyecto: "Aura Production")

Crea un segundo proyecto en Coolify para las aplicaciones. Ambas se conectarán al repositorio de GitHub, apuntando a sus respectivos subdirectorios.

### A. API (Bun + Prisma)

La API requiere que Nixpacks instale dependencias de Bun y ejecute la generación de Prisma antes de iniciar.

**Configuración en Coolify**

- Build Pack: Nixpacks.
- Base Directory: `packages/api` (o la raíz si el monorepo lo requiere).
- Install Command: `bun install`
- Build Command: `bun x prisma generate`
- Start Command: `bun src/index.ts`

### B. Dashboard (Astro híbrido)

Astro en modo híbrido necesita un runtime para rutas SSR.

**Configuración en Coolify**

- Build Pack: Nixpacks.
- Base Directory: `packages/dashboard`.
- Install Command: `bun install`
- Build Command: `bun run build`
- Start Command: `bun ./dist/server/entry.mjs` (ajustar según adaptador de Astro).

## 3) Configuración Nixpacks

Para garantizar un despliegue determinista, coloca estos archivos en la raíz de cada paquete.

### `nixpacks.toml` (API)

```toml
[phases.setup]
nixPkgs = ['bun']

[phases.install]
cmds = ['bun install']

[phases.build]
cmds = ['bun x prisma generate']

[start]
cmd = 'bun src/index.ts'
```

### `nixpacks.toml` (Dashboard)

```toml
[phases.setup]
nixPkgs = ['bun']

[phases.install]
cmds = ['bun install']

[phases.build]
cmds = ['bun run build']

[start]
cmd = 'bun ./dist/server/entry.mjs'
```

## 4) Variables de entorno (Secrets)

Configura estas variables en Coolify para cada aplicación:

| Aplicación | Variable | Valor sugerido |
| --- | --- | --- |
| API | DATABASE_URL | `postgresql://user:pass@internal-db-host:5432/db` |
| API | REDIS_URL | `redis://:pass@internal-redis-host:6379` |
| Dashboard | PUBLIC_API_URL | `https://api.tudominio.com` |
| Dashboard | API_SECRET_KEY | (Generada para comunicación Server-to-Server) |

## 5) Estrategia de salud (Healthchecks)

Para evitar tiempos de inactividad durante los redeploys en tu KVM 2:

- API: configurar healthcheck en `/health` (si existe) o `/metrics`.
- Dashboard: healthcheck en `/`.