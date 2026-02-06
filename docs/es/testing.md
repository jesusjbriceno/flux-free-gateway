# Testing y Cobertura en Aura-Free-Gateway

Este documento detalla la estrategia de pruebas y calidad del proyecto.

## 🚀 Estrategia de Pruebas
Aura utiliza el **test runner nativo de Node.js** (disponible desde Node.js 18/20) para evitar dependencias pesadas y aprovechar la velocidad del runtime.

### Ejecución de Tests
Para ejecutar todos los tests del monorepo:
```bash
node --experimental-strip-types --test **/*.test.ts
```

Para ejecutar tests de un paquete específico:
```bash
cd packages/api
node --experimental-strip-types --test src/**/*.test.ts
```

## 📊 Cobertura (Coverage)
La cobertura de código se gestiona de forma nativa. Para generar un reporte de cobertura:
```bash
node --test --experimental-test-coverage --test-reporter=spec --test-reporter-destination=stdout --test-reporter=lcov --test-reporter-destination=coverage.lcov
```

### Objetivos de Cobertura
- **Lógica de Providers**: 90%+
- **Middleware de Auth**: 100%
- **Utilidades de i18n**: 100%

## 🛠️ Herramientas Utilizadas
- **Node.js Test Runner**: Suite principal.
- **Prisma Mocking**: Para pruebas de base de datos sin persistencia real.
- **Sinon / Proxyquire**: Para stubs y mocks de red (llamadas a APIs de IA).

## 🧪 Tipos de Tests
1. **Unitarios**: Pruebas de funciones puras, como traductores o formateadores.
2. **Integración**: Flujos de autenticación y rotación de modelos con bases de datos en memoria o mocks.
3. **E2E (Próximamente)**: Pruebas de flujo completo en el Dashboard.
