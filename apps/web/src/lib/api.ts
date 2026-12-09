const API_BASE = process.env.NEXT_PUBLIC_API_URL ?? 'http://127.0.0.1:4000/api/v1';
let accessToken: string | null = null;
let refreshInFlight: Promise<SessionPayload> | null = null;

export interface SessionPayload { user: { id: string; email: string; displayName: string; status: string }; organization: { id: string; name: string; slug: string }; role: string; accessToken?: string; expiresIn?: number }
export interface PageResult<T> { data: T[]; pagination: { page: number; pageSize: number; total: number; pages: number } }
export class ApiError extends Error { constructor(public readonly status: number, public readonly code: string, message: string) { super(message); } }
export function setAccessToken(token: string | null): void { accessToken = token; }

async function request<T>(path: string, init: RequestInit = {}, retry = true): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !headers.has('content-type')) headers.set('content-type', 'application/json');
  if (accessToken) headers.set('authorization', `Bearer ${accessToken}`);
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: 'include', cache: 'no-store' });
  if (response.status === 401 && retry && !path.includes('/auth/')) {
    try {
      await api.refresh();
      return request<T>(path, init, false);
    } catch { setAccessToken(null); if (typeof window !== 'undefined') window.dispatchEvent(new Event('session-expired')); }
  }
  if (!response.ok) {
    if (response.status === 204) return undefined as T;
    const body: unknown = await response.json().catch(() => null);
    const payload = typeof body === 'object' && body !== null && 'error' in body ? (body as { error?: { code?: string; message?: string } }).error : undefined;
    throw new ApiError(response.status, payload?.code ?? 'REQUEST_FAILED', payload?.message ?? `Request failed (${response.status})`);
  }
  if (response.status === 204) return undefined as T;
  return response.json() as Promise<T>;
}

function queryString(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) if (value !== undefined && String(value) !== '') search.set(key, String(value));
  const result = search.toString(); return result ? `?${result}` : '';
}

export const api = {
  async login(body: { email: string; password: string; organizationId?: string }): Promise<SessionPayload & { accessToken: string }> { return request('/auth/login', { method: 'POST', body: JSON.stringify(body) }); },
  async register(body: { organizationName: string; organizationSlug: string; displayName: string; email: string; password: string }): Promise<SessionPayload & { accessToken: string }> { return request('/auth/register', { method: 'POST', body: JSON.stringify(body) }); },
  async refresh(): Promise<SessionPayload> {
    if (!refreshInFlight) refreshInFlight = request<SessionPayload & { accessToken: string }>('/auth/refresh', { method: 'POST', body: '{}' }, false).then((value) => { setAccessToken(value.accessToken ?? null); return value; }).finally(() => { refreshInFlight = null; });
    return refreshInFlight;
  },
  async logout(): Promise<void> { await request('/auth/logout', { method: 'POST' }, false); },
  me: () => request<SessionPayload>('/auth/me'),
  changePassword: (body: { currentPassword: string; newPassword: string }) => request<void>('/auth/password', { method: 'POST', body: JSON.stringify(body) }),
  list: <T>(organizationId: string, resource: string, params: Record<string, string | number | undefined> = {}) => request<PageResult<T>>(`/organizations/${organizationId}/${resource}${queryString(params)}`),
  get: <T>(organizationId: string, resource: string, id: string) => request<{ data: T }>(`/organizations/${organizationId}/${resource}/${id}`),
  create: <T>(organizationId: string, resource: string, body: unknown) => request<{ data: T }>(`/organizations/${organizationId}/${resource}`, { method: 'POST', body: JSON.stringify(body) }),
  update: <T>(organizationId: string, resource: string, id: string, body: unknown) => request<{ data: T }>(`/organizations/${organizationId}/${resource}/${id}`, { method: 'PATCH', body: JSON.stringify(body) }),
  remove: (organizationId: string, resource: string, id: string) => request<void>(`/organizations/${organizationId}/${resource}/${id}`, { method: 'DELETE' }),
  organization: <T>(organizationId: string) => request<{ organization: T }>(`/organizations/${organizationId}`),
  updateOrganization: <T>(organizationId: string, body: unknown) => request<{ data: T }>(`/organizations/${organizationId}`, { method: 'PATCH', body: JSON.stringify(body) }),
  audit: <T>(organizationId: string, params: Record<string, string | number | undefined>) => request<PageResult<T>>(`/audit/organizations/${organizationId}/audit-events${queryString(params)}`),
  setAccountStatus: <T>(organizationId: string, userId: string, status: 'ACTIVE' | 'SUSPENDED') => request<{ user: T }>(`/admin/organizations/${organizationId}/members/${userId}/status`, { method: 'PATCH', body: JSON.stringify({ status }) }),
};
