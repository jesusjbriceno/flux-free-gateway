🚀 Plan de Despliegue: Ecosistema Aura en Coolify (Monorepo)

Este documento contiene las configuraciones exactas para desplegar tu infraestructura en un VPS KVM 2, gestionando correctamente las dependencias entre paquetes.

1. Proyecto: "Servicios Comunes" (Base de Datos)

Crea este proyecto primero para establecer la red interna.

PostgreSQL

Servicio: PostgreSQL

Internal DNS: postgresql:5432

Redis

Servicio: Redis

Internal DNS: redis:6379

2. Proyecto: "Aura Apps"

Para cada aplicación, configura el origen de GitHub y ajusta los siguientes campos en la pestaña General.

Aplicación A: API

Base Directory: / (Mantenemos el root para acceder a /packages/shared).

Build Pack: Nixpacks.

Install Command: bun install (Instala todas las dependencias del monorepo).

Build Command: bun x prisma generate --schema=packages/api/prisma/schema.prisma

Start Command: bun packages/api/src/index.ts

Aplicación B: Dashboard

Base Directory: /

Build Pack: Nixpacks.

Install Command: bun install

Build Command: bun run build --filter dashboard (O el comando de build de tu root).

Start Command: bun packages/dashboard/dist/server/entry.mjs

3. Ficheros de Configuración Nixpacks (Actualizados)

Debes colocar estos archivos en la raíz del repositorio para que Coolify los detecte si el Base Directory es /. Sin embargo, la mejor práctica en Coolify para monorepos es usar nombres específicos si Nixpacks lo permite o configurar los comandos directamente en la UI.

/packages/api/nixpacks.toml

[phases.setup]
nixPkgs = ["bun", "openssl"]

[phases.install]
cmds = ["bun install"]

[phases.build]
# IMPORTANTE: Ruta al esquema de prisma relativa al root
cmds = ["bun x prisma generate --schema=packages/api/prisma/schema.prisma"]

[start]
cmd = "bun packages/api/src/index.ts"


/packages/dashboard/nixpacks.toml

[phases.setup]
nixPkgs = ["bun"]

[phases.install]
cmds = ["bun install"]

[phases.build]
cmds = ["cd packages/dashboard && bun run build"]

[start]
cmd = "bun packages/dashboard/dist/server/entry.mjs"


4. Configuración del Proxy y Healthcheck (UI de Coolify)

API (api.tudominio.com)

Domains: https://api.tudominio.com

Healthcheck: - Path: /metrics

Port: 3000

Dashboard (dashboard.tudominio.com)

# 🚀 Plan de Despliegue — Aura (Coolify, Monorepo)

Este documento describe la configuración recomendada para desplegar el monorepo Aura en Coolify. Está pensado para un VPS (KVM) y asume que los servicios de datos (Postgres, Redis) se despliegan primero, y que las aplicaciones (API, Dashboard) consumen esos servicios por DNS internos.

---

## 1. Resumen y orden de despliegue

- 1) Proyecto: Servicios Compartidos (Postgres, Redis). Crear primero.
- 2) Proyecto: API (packages/api). Deploy independiente.
- 3) Proyecto: Dashboard (packages/dashboard). Deploy independiente.

Esto garantiza que la API encuentre la base de datos y Redis al arrancar.

---

## 2. Servicios de datos (proyecto "Servicios Comunes")

- **PostgreSQL**
	- Servicio: `postgresql`
	- Puerto interno: `5432`
	- En Coolify: crea una App tipo base de datos (o usa contenedor oficial) y apunta el resto de apps al host/puerto internos proporcionados por Coolify.

- **Redis**
	- Servicio: `redis`
	- Puerto interno: `6379`

> Nota: en la UI de Coolify suele aparecer un host DNS interno (ej. `postgresql` o una IP interna); usa ese host desde la API.

---

## 3. Aplicaciones (proyectos Aura)

En Coolify crea una aplicación por cada componente (API, Dashboard). Para cada app, en la sección **General** configura al menos: `Base Directory`, `Build Pack`, `Install Command`, `Build Command`, `Start Command` y las variables de entorno necesarias.

### 3.1 API (recomendado)

- **Base Directory**: `/` (root del repo) — permite acceder a `packages/*`.
- **Build Pack**: `nixpacks` (si está disponible en tu plan). Alternativa: usar comandos personalizados.
- **Install Command**:

```sh
bun install --frozen-lockfile
```

- **Build Command**:

```sh
bun x prisma generate --schema=packages/api/prisma/schema.prisma
```

- **Start Command**:

```sh
bun src/index.ts
```

> Alternativa si usas `nixpacks.toml` en `packages/api`: el `start` puede ejecutar migraciones/seed antes de arrancar (ver `packages/api/nixpacks.toml`).

### 3.2 Dashboard

- **Base Directory**: `/`
- **Build Pack**: `nixpacks`
- **Install Command**:

```sh
bun install --frozen-lockfile
```

- **Build Command** (ejecuta desde root o desde `packages/dashboard`):

```sh
# desde root (recomendado en monorepo)
bun run build --filter dashboard
# o
cd packages/dashboard && bun run build
```

- **Start Command**:

```sh
bun ./packages/dashboard/dist/server/entry.mjs
```

---

## 4. Ejemplos de `nixpacks.toml` (sugeridos)

Coloca estos archivos en `packages/api/nixpacks.toml` y `packages/dashboard/nixpacks.toml`. Coolify detectará el `nixpacks.toml` si el `Base Directory` apunta al root o al paquete correspondiente.

### `packages/api/nixpacks.toml`

```toml
[phases.setup]
nixPkgs = ['bun', 'openssl']

[phases.install]
cmds = ['bun install --frozen-lockfile']

[phases.build]
# Generar cliente Prisma para producción
cmds = ['bun x prisma generate --schema=packages/api/prisma/schema.prisma']

[start]
# Opcional: ejecutar migraciones/seed antes de arrancar
cmd = 'bun x prisma migrate deploy && bun src/db/seed.ts && bun src/index.ts'
```

### `packages/dashboard/nixpacks.toml`

```toml
[phases.setup]
nixPkgs = ['bun']

[phases.install]
cmds = ['bun install --frozen-lockfile']

[phases.build]
cmds = ['cd packages/dashboard && bun run build']

[start]
cmd = 'bun ./packages/dashboard/dist/server/entry.mjs'
```

---

## 5. Proxy / Domains / Healthchecks (Coolify UI)

- **API**
	- Domains: `api.tudominio.com`
	- Healthcheck path: `/metrics`
	- Port interno: `3000` (ver `start` en `nixpacks.toml`)

- **Dashboard**
	- Domains: `dashboard.tudominio.com`
	- Healthcheck path: `/`
	- Port interno: `3000` (si el servidor SSR de Astro expone 3000)

> Tip: ajusta los puertos si tu `start` expone otro puerto (por ejemplo `4321`).

---

## 6. Variables de entorno recomendadas

- `DATABASE_URL` — URL de Postgres que Coolify te provea o la IP/host interno.
- `REDIS_URL` — URL de Redis.
- `ROOT_EMAIL`, `ROOT_LANG` — usados por el seed.
- Proveedores de IA: `OPENAI_API_KEY`, `ANTHROPIC_API_KEY`, `GOOGLE_API_KEY`, etc.

Incluye estas variables en la sección de **Environment** de la app en Coolify (por entorno: staging/production).

---

## 7. Checklist de despliegue

1. Crear proyecto Servicios Compartidos y arrancar Postgres/Redis.
2. Añadir variables de entorno en Coolify (DATABASE_URL, REDIS_URL, ROOT_EMAIL, keys).
3. Desplegar API (probar healthcheck `/metrics`).
4. Ejecutar migraciones y verificar tablas.
5. Ejecutar seed (si la DB está vacía) o confirmar datos existentes.
6. Desplegar Dashboard y verificar acceso público.

---

## 8. Notas y recomendaciones

- El seed de Prisma (`packages/api/src/db/seed.ts`) está diseñado con `upsert`, por lo que es idempotente y seguro ejecutarlo varias veces.
- Si Coolify no soporta bien monorepos con `nixpacks.toml` en subcarpetas, configura los comandos directamente en la UI de cada App (Install/Build/Start).
- Para entornos de CI/CD automatizados (GitHub Actions), genera el cliente de Prisma antes de los tests: `bun x prisma generate`.

---

Si quieres, aplico cambios adicionales (por ejemplo: añadir comandos exactos para los scripts de inicio, o una sección específica para rollback y backups).