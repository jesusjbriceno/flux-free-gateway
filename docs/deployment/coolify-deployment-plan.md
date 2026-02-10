🚀 Plan de Despliegue: Ecosistema Aura en Coolify (Monorepo)

Este documento contiene las configuraciones exactas para desplegar tu infraestructura en un VPS KVM 2 de Hostinger.

1. Configuración de Base de Datos y Redis (Proyecto: Infra)

Crea los servicios de PostgreSQL y Redis primero. Anota sus nombres de servicio (ej: postgresql y redis) para la red interna.

2. Aplicación: API (Bun + Prisma)

Base Directory: /

Build Pack: Nixpacks

Install Command: bun install

Build Command: bun x prisma generate --schema=packages/api/prisma/schema.prisma

Start Command: bun packages/api/src/index.ts

Fichero packages/api/nixpacks.toml (Copy-Paste)

[phases.setup]
nixPkgs = ["bun", "openssl"]

[phases.install]
cmds = ["bun install"]

[phases.build]
cmds = ["bun x prisma generate --schema=packages/api/prisma/schema.prisma"]

[start]
cmd = "bun packages/api/src/index.ts"


3. Aplicación: Dashboard (Astro Hybrid)

Base Directory: /

Build Pack: Nixpacks

Install Command: bun install

Build Command: cd packages/dashboard && bun run build

Start Command: cd packages/dashboard && bun ./dist/server/entry.mjs

Fichero packages/dashboard/nixpacks.toml (Copy-Paste Corregido)

[phases.setup]
nixPkgs = ["bun"]

[phases.install]
cmds = ["bun install"]

[phases.build]
# Cambiamos al directorio del paquete para que Astro genere el dist localmente
cmds = ["cd packages/dashboard && bun run build"]

[start]
# IMPORTANTE: Ejecutamos DESDE el directorio del paquete para evitar errores de rutas
cmd = "cd packages/dashboard && bun ./dist/server/entry.mjs"


4. Configuración de Red y Dominios (Proxy)

API (https://api.tudominio.com)

Domains: Configura tu subdominio de API.

Healthcheck:

Path: /metrics

Port: 3000

Dashboard (https://dashboard.tudominio.com)

Domains: Configura tu subdominio principal.

Healthcheck:

Path: /

Port: 3000

5. Solución de Errores Comunes en Monorepos

Error "No such file": Asegúrate de que el comando start incluya el cd packages/dashboard.

Error "Prisma Client": Si el API falla, verifica que openssl esté en nixPkgs.

Memoria KVM 2: Si el build falla por falta de RAM, ve a las configuraciones de Coolify y limita los "Concurrent Builds" a 1.