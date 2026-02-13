/**
 * Authenticated fetch helper for Flux Gate Dashboard.
 * Uses localStorage token and Authorization header.
 */

const getApiUrl = (): string => {
  try {
    return import.meta.env.PUBLIC_API_URL || '';
  } catch {
    return '';
  }
};

/**
 * Perform an authenticated fetch request using HttpOnly cookies.
 * Automatically prepends the API base URL and includes credentials.
 *
 * @param path  - API path (e.g. `/api/v1/admin/users`)
 * @param init  - Standard RequestInit options (method, body, headers, etc.)
 * @returns       The raw Response object
 *
 * @example
 * ```ts
 * const res = await fetchAuth('/api/v1/admin/users');
 * const users = await res.json();
 * ```
 */
export async function fetchAuth(path: string, init: RequestInit = {}): Promise<Response> {
  const apiUrl = getApiUrl();

  const headers = new Headers(init.headers);

  // Set JSON content-type when body is present and no content-type is set
  if (init.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('flux_token');
    if (token && !headers.has('Authorization')) {
      headers.set('Authorization', `Bearer ${token}`);
    }
  }

  return fetch(`${apiUrl}${path}`, {
    ...init,
    headers,
  });
}

/**
 * Convenience wrapper: performs fetchAuth and parses JSON response.
 * Throws on non-ok responses with the server error message.
 */
export async function fetchAuthJSON<T = unknown>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await fetchAuth(path, init);

  if (response.status === 401 && typeof window !== 'undefined') {
    console.warn('[fetchAuthJSON] 401 Unauthorized - clearing token');
    localStorage.removeItem('flux_token');
    window.location.href = '/login';
    throw new Error('Sesión expirada o inválida');
  }

  if (!response.ok) {
    let message = `Request failed (${response.status})`;
    try {
      const errData = await response.json();
      if (errData.error) message = errData.error;
    } catch { /* ignore parse errors */ }
    throw new Error(message);
  }

  return response.json() as Promise<T>;
}
