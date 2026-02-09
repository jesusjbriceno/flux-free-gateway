import { existsSync, readFileSync } from 'fs';

/**
 * Lee un secreto de Docker Secrets (archivo en /run/secrets/) o de variables de entorno.
 * En producción Docker, el secret se monta como archivo.
 * En desarrollo local, se usa la variable de entorno directamente.
 *
 * @param envVar — nombre de la variable de entorno (ej: 'JWT_SECRET')
 * @param secretName — nombre del archivo en /run/secrets/ (ej: 'jwt_secret')
 */
export function getSecret(envVar: string, secretName?: string): string {
  // 1. Intentar leer Docker Secret (archivo)
  const secretFile = `/run/secrets/${secretName ?? envVar.toLowerCase()}`;
  if (existsSync(secretFile)) {
    return readFileSync(secretFile, 'utf-8').trim();
  }

  // 2. Fallback a variable de entorno
  const value = process.env[envVar];
  if (!value) {
    throw new Error(
      `Secret "${envVar}" no encontrado. ` +
      `Configúralo en .env o como Docker Secret en /run/secrets/${secretName ?? envVar.toLowerCase()}`
    );
  }
  return value;
}
