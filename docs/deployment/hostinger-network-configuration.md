# Guia de conectividad interna (Hostinger VPS)

Debido a que estas en un VPS KVM 2 con recursos limitados, la comunicacion interna es critica para evitar el overhead del proxy.

## 1) Resolucion de nombres

- Coolify utiliza una red Docker bridge por defecto.
- Usa el service name definido en Coolify para las cadenas de conexion.
- Ejemplo: si tu base de datos se llama `flux-db`, el host en tu `DATABASE_URL` debe ser `flux-db`.

## 2) Optimizacion de PostgreSQL

En un KVM 2, ajusta los parametros de memoria en la configuracion de la base de datos de Coolify (PostgreSQL -> Settings):

- `max_connections`: 50 (suficiente para API + Dashboard).
- `shared_buffers`: 256MB.

## 3) Seguridad de red

- Firewall del VPS: asegúrate de que solo los puertos 80, 443 y el puerto de Coolify (normalmente 8000) esten abiertos al publico.
- Bases de datos: no marques la casilla "Make it public" en el panel de Coolify para PostgreSQL o Redis. La comunicacion debe ser estrictamente de contenedor a contenedor.

## 4) Gestion de secretos en Astro

Dado que usas un dashboard hibrido:

- Usa variables con prefijo `PUBLIC_` solo para lo que deba conocer el navegador.
- Las claves de API o secretos de DB deben ir en variables sin prefijo y solo seran accesibles en rutas de servidor (SSR).