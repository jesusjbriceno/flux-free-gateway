# 🚀 Guía de Despliegue

Aura-Free-Gateway está diseñado para ser flexible y fácil de desplegar. Ofrecemos tres formas principales de ejecutar el ecosistema según tus necesidades.

## 📋 Prerrequisitos

- [Docker](https://docs.docker.com/get-docker/) y Docker Compose.
- [Bun](https://bun.sh/) (Opcional, pero recomendado para ejecución local).

---

## 🏗️ Opciones de Despliegue

### 1. Stack Completo en Docker (Recomendado para Producción/Inicio Rápido)
Este modo compila y ejecuta todo (API, Dashboard, Postgres, Redis) en contenedores aislados.

- **Ideal para**: Uso directo, entornos similares a producción, probar sin dependencias locales.
- **Comandos**:
  ```bash
  ./start-docker-stack.sh
  ```
- **Resultado**:
  - API: `http://localhost:3000`
  - Dashboard: `http://localhost:4321`

### 2. Modo Híbrido (Recomendado para Desarrolladores)
Ejecuta Postgres y Redis en contenedores Docker, pero corre el API y el Dashboard localmente con `bun dev`. Esto permite una recarga rápida (hot-reload) manteniendo la infraestructura portable.

- **Ideal para**: Desarrollar nuevas funciones, depurar proveedores.
- **Comandos**:
  ```bash
  ./start-hybrid-aura.sh
  ```
- **Resultado**:
  - API: `http://localhost:3000` (Proceso local)
  - Dashboard: `http://localhost:4321` (Proceso local)
  - Base de datos: `localhost:5432` (Docker)
  - Redis: `localhost:6379` (Docker)

### 3. Infraestructura Externa (Control Manual)
Asume que ya tienes Postgres y Redis en ejecución (ya sea localmente o gestionados). Este script solo arranca las aplicaciones.

- **Ideal para**: Desplegar en plataformas con bases de datos gestionadas (RDS, Upstash, etc.).
- **Comandos**:
  ```bash
  ./start-apps.sh
  ```

---

## 🛠️ Configuración

Configura tu entorno duplicando los archivos `.env-example` en cada paquete o creando un `.env` en la raíz.

### Variables Clave
| Variable | Descripción | Valor por defecto |
|----------|-------------|---------|
| `DATABASE_URL` | Cadena de conexión de Prisma | `postgresql://...` |
| `REDIS_URL` | Cadena de conexión de Redis | `redis://localhost:6379` |
| `JWT_SECRET` | Secreto para firmar tokens | (Requerido) |
| `ROOT_EMAIL` | Email del admin inicial | (Requerido) |

---

## 🛑 Detener los Servicios

- **Para Aplicaciones Locales/Híbridas**:
  ```bash
  ./stop-apps.sh
  ```
- **Para Contenedores Docker**:
  ```bash
  docker-compose down
  ```

---

## 🔐 Configuración Inicial

En el primer arranque:
1. El sistema ejecutará automáticamente las migraciones de Prisma.
2. Se crearán los datos iniciales (seed) con modelos por defecto (ej. `gemini-1.5-flash`).
3. Accede al dashboard en `http://localhost:4321` e inicia sesión con el `ROOT_EMAIL` configurado.
