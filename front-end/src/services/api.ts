const API_TOKEN_KEY = 'skaii_api_token_v1';
const API_BASE = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '');

export class ApiHttpError extends Error {
  readonly status: number;
  readonly errors?: Record<string, string[]>;

  constructor(message: string, status: number, errors?: Record<string, string[]>) {
    super(message);
    this.name = 'ApiHttpError';
    this.status = status;
    this.errors = errors;
  }
}

export class ApiNetworkError extends Error {
  constructor(message = 'Serveur Laravel inaccessible.') {
    super(message);
    this.name = 'ApiNetworkError';
  }
}

export function getStoredToken(): string | null {
  try {
    return localStorage.getItem(API_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setStoredToken(token: string | null): void {
  try {
    if (token) localStorage.setItem(API_TOKEN_KEY, token);
    else localStorage.removeItem(API_TOKEN_KEY);
  } catch {
    // ignore storage errors
  }
}

export function buildApiUrl(path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return `${API_BASE}${normalized}`;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  skipAuth?: boolean;
}

export async function apiRequest<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, skipAuth = false } = options;
  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (!skipAuth) {
    const token = getStoredToken();
    if (token) {
      headers.Authorization = `Bearer ${token}`;
    }
  }

  let payload: BodyInit | undefined;
  if (body instanceof FormData) {
    payload = body;
  } else if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
    payload = JSON.stringify(body);
  }

  let response: Response;
  try {
    response = await fetch(buildApiUrl(path), {
      method,
      headers,
      body: payload,
    });
  } catch {
    throw new ApiNetworkError();
  }

  let parsed: Record<string, unknown> | null = null;
  const contentType = response.headers.get('content-type') ?? '';
  if (contentType.includes('application/json')) {
    try {
      parsed = (await response.json()) as Record<string, unknown>;
    } catch {
      parsed = null;
    }
  }

  if (!response.ok) {
    if (response.status === 401 && !skipAuth) {
      setStoredToken(null);
    }

    const errors = parsed?.errors as Record<string, string[]> | undefined;
    const firstValidationError = errors
      ? Object.values(errors).flat().find((msg) => typeof msg === 'string' && msg.length > 0)
      : undefined;

    const message =
      firstValidationError ??
      (typeof parsed?.message === 'string' ? parsed.message : `Erreur HTTP ${response.status}`);

    throw new ApiHttpError(message, response.status, errors);
  }

  return (parsed ?? {}) as T;
}

/**
 * Fetch a protected binary file (e.g. Début PDF) with the Sanctum Bearer token
 * and return an object URL safe for <iframe> preview and <a download>.
 */
export async function fetchAuthorizedBlobUrl(path: string): Promise<string> {
  const token = getStoredToken();
  const headers: Record<string, string> = {};
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response: Response;
  try {
    response = await fetch(buildApiUrl(path), { headers });
  } catch {
    throw new ApiNetworkError();
  }

  if (!response.ok) {
    throw new ApiHttpError('Impossible de charger le fichier PDF.', response.status);
  }

  const blob = await response.blob();
  return URL.createObjectURL(blob);
}
