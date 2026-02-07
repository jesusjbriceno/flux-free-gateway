# 💬 Documentación de la API de Chat

La API de Chat es el núcleo de Aura-Free-Gateway. Permite interactuar con diversos modelos de IA a través de un único endpoint unificado que gestiona automáticamente la rotación de modelos para optimizar el uso de las capas gratuitas.

## Endpoint: `POST /api/v1/chat`

### Autenticación
Todas las solicitudes requieren un token JWT válido en la cabecera `Authorization`.
```http
Authorization: Bearer <tu-jwt-token>
```
*Consulta la [Guía de Autenticación de Aplicaciones](./auth-apps.es.md) o la [Guía de Google OAuth](./google-oauth.es.md) para saber cómo obtener un token.*

## 1. Formato de Solicitud

La API soporta tanto un formato simple de mensaje único (legado) como un formato robusto de historial de mensajes multi-turno.

### Formato Multi-turno (Recomendado)
Usa este formato para mantener el contexto de la conversación.
```json
{
  "messages": [
    { "role": "system", "content": "Eres un asistente especializado en programación." },
    { "role": "user", "content": "¿Cómo uso los filtros en JavaScript?" },
    { "role": "assistant", "content": "Puedes usar el método .filter()..." },
    { "role": "user", "content": "¿Puedes darme un ejemplo con objetos?" }
  ]
}
```

### Formato de Mensaje Único (Legado)
```json
{
  "message": "¿Cuál es la capital de Francia?"
}
```

## 2. Formato de Respuesta

La API devuelve una respuesta estandarizada independientemente del proveedor utilizado (OpenAI, Anthropic, Gemini, etc.).

```json
{
  "content": "El array filtrado se vería así...",
  "usage": {
    "promptTokens": 120,
    "completionTokens": 250,
    "totalTokens": 370
  },
  "model_used": "claude-3-5-sonnet-20240620",
  "provider": "anthropic"
}
```

### Campos de Respuesta:
- `content`: El texto de respuesta generado por la IA.
- `usage`: Detalles del consumo de tokens (puede variar ligeramente según el proveedor).
- `model_used`: El ID específico del modelo seleccionado por el sistema de rotación.
- `provider`: El nombre del proveedor que gestionó la solicitud.

## 3. Ejemplos de Uso

### Usando `fetch` (JavaScript)

```javascript
const response = await fetch('http://localhost:3000/api/v1/chat', {
  method: 'POST',
  headers: {
    'Authorization': 'Bearer TU_TOKEN',
    'Content-Type': 'application/json'
  },
  body: JSON.stringify({
    messages: [
      { role: 'user', content: '¡Hola, Aura!' }
    ]
  })
});

const data = await response.json();
console.log(data.content);
```

### Usando `curl`

```bash
curl -X POST http://localhost:3000/api/v1/chat \
  -H "Authorization: Bearer TU_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "messages": [
      { "role": "user", "content": "Cuéntame un chiste." }
    ]
  }'
```

## 4. Lógica de Rotación de Modelos

Aura-Free-Gateway utiliza un sistema de rotación inteligente para maximizar la eficiencia:
1. **Round Robin**: Las solicitudes se distribuyen secuencialmente entre todos los modelos `ACTIVE`.
2. **Caché Distribuida**: Mediante Redis y un contador atómico, la rotación se mantiene consistente incluso entre múltiples instancias del API.
3. **Prioridad Interna**: Aunque actualmente utiliza un balanceo Round Robin, el sistema está preparado para priorizar modelos según peso o disponibilidad.
4. **Auto-sincronización**: Si un modelo se desactiva o añade en el dashboard, el sistema sincroniza inmediatamente la caché para reflejar el cambio.
