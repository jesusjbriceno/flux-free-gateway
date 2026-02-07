# Aura-Free-Gateway: Database Schema

Este documento describe la estructura de datos utilizada por el sistema, gestionada a través de Prisma.

## 📊 Entity Relationship Diagram

```mermaid
erDiagram
    User {
        String id PK
        String email UK
        String name
        Role role
        Lang lang_preference
        DateTime createdAt
        DateTime updatedAt
    }
    Application {
        String id PK
        String name
        String clientId UK
        String clientSecret UK
        DateTime createdAt
        DateTime updatedAt
    }
    AIModel {
        String id PK
        String name
        String provider
        String providerKey
        Json config
        ModelStatus status
        Int priority
        DateTime createdAt
        DateTime updatedAt
    }
```

## 🛠️ Models

### User
Representa a los usuarios autorizados en el sistema.
- **id**: Identificador único (CUID).
- **email**: Correo electrónico único (usado para OAuth).
- **name**: Nombre mostrado del usuario.
- **role**: Nivel de acceso (`ROOT`, `ADMIN`, `APP`).
- **lang_preference**: Idioma preferido para la interfaz.

### Application
Representa las aplicaciones externas que consumen el API.
- **id**: Identificador único (CUID).
- **name**: Nombre de la aplicación.
- **clientId**: ID de cliente para autenticación (UUID).
- **clientSecret**: Secreto de cliente para autenticación (UUID).

### AIModel
Representa los modelos de IA configurados en la rotación.
- **id**: Identificador único (CUID).
- **name**: Nombre del modelo (ej. `gpt-4o`).
- **provider**: Proveedor del modelo (ej. `OpenAI`, `Anthropic`).
- **providerKey**: Clave de API del proveedor.
- **config**: Configuración JSON adicional.
- **status**: Estado actual (`ACTIVE`, `INACTIVE`, `ERROR`).
- **priority**: Prioridad en el sistema de rotación (mayor es primero).

## 🔢 Enums

### Role
- `ROOT`: Superusuario con acceso total (creado automáticamente para el `ROOT_EMAIL`).
- `ADMIN`: Administrador con acceso a la gestión de modelos y usuarios.
- `APP`: Usuario estándar o aplicación externa.

### Lang
- `ES`, `EN`, `IT`, `FR`, `PT`, `DE`: Idiomas soportados por el sistema.

### ModelStatus
- `ACTIVE`: El modelo está disponible para ser usado.
- `INACTIVE`: El modelo está desactivado manualmente.
- `ERROR`: El modelo se ha marcado como erróneo tras fallos en peticiones.

---
*Ubicación del esquema original:* [schema.prisma](file:///d:/WF/ai-agent/packages/api/prisma/schema.prisma)
