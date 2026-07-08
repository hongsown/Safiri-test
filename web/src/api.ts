const BASE_URL = 'http://localhost:3000';

async function request(path: string, options: RequestInit = {}) {
  const res = await fetch(`${BASE_URL}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', 'X-Actor': 'ops-dashboard', ...options.headers },
  });
  if (!res.ok) {
    const body = await res.json().catch(() => ({}));
    throw new Error(body.message ?? `Request failed: ${res.status}`);
  }
  return res.status === 204 ? null : res.json();
}

export const api = {
  listShipments: () => request('/shipments'),
  getShipment: (id: string) => request(`/shipments/${id}`),
  createShipment: (data: Record<string, unknown>) =>
    request('/shipments', { method: 'POST', body: JSON.stringify(data) }),
  ingestDocument: (id: string, rawPayload: Record<string, unknown>) =>
    request(`/shipments/${id}/documents`, { method: 'POST', body: JSON.stringify({ rawPayload }) }),
  validate: (id: string) => request(`/shipments/${id}/validate`, { method: 'POST' }),
  getIssues: (id: string) => request(`/shipments/${id}/issues`),
  getReadinessReport: (id: string) => request(`/shipments/${id}/readiness-report`),
  getAuditLog: (id: string) => request(`/shipments/${id}/audit-log`),
};
