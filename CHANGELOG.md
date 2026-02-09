# Changelog

Todos los cambios notables en este proyecto serán documentados en este archivo.

El formato se basa en [Keep a Changelog](https://keepachangelog.com/es-ES/1.0.0/),
y este proyecto adhiere a [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.0.0] - 2026-02-07

### Added
- Documentación OpenAPI 3.0 completa en `context/openapi.json`.
- Archivo `AGENTS.md` con directrices evolucionadas para asistentes IA.
- Política de versionado obligatorio al hacer commit en `develop` y `main`.
- Sistema de rotación de modelos con patrón Strategy.
- Integración con Google OAuth 2.0 y sistema de Whitelist.
- Dashboard administrativo con gestión de modelos, aplicaciones y usuarios.
- Soporte i18n para 6 idiomas (ES, EN, IT, FR, PT, DE).

### Fixed
- Error 403 Forbidden en el dashboard para usuarios con rol `ROOT`.
- Falta de cabecera de autorización en el componente `TestChat`.
- Ajustes de tipos en el middleware de autenticación del API.

### Changed
- Refactorización del middleware de seguridad para mejor manejo de errores.
- Actualización de estilos en el Dashboard usando Tailwind CSS v4.

---
[1.0.0]: https://github.com/jesusjbriceno/aura-free-gateway/releases/tag/v1.0.0
