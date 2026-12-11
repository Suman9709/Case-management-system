export const API_BASE = import.meta.env.VITE_API_URL ?? "http://localhost:8000";

type CsrfResponse = { detail: string; csrfToken: string };
let csrfToken: string | undefined;

async function fetchCsrf(): Promise<CsrfResponse> {
  const response = await fetch(`${API_BASE}/users/csrf/`, { credentials: "include" });
  const data = await response.json().catch(() => null) as CsrfResponse | null;
  if (!response.ok || !data?.csrfToken) {
    throw new Error(data?.detail ?? `Could not get CSRF token (${response.status})`);
  }
  csrfToken = data.csrfToken;
  return data;
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData)) headers.set("Content-Type", "application/json");
  const method = (init.method ?? "GET").toUpperCase();
  if (!["GET", "HEAD", "OPTIONS"].includes(method)) {
    const csrf = csrfToken ?? (await fetchCsrf()).csrfToken;
    headers.set("X-CSRFToken", csrf);
  }
  const response = await fetch(`${API_BASE}${path}`, { ...init, headers, credentials: "include" });
  if (!response.ok) {
    if (response.status === 401 && path !== "/users/token/refresh/" && path !== "/users/login/") {
      const csrf = csrfToken ?? (await fetchCsrf()).csrfToken;
      const refresh = await fetch(`${API_BASE}/users/token/refresh/`, { method: "POST", credentials: "include", headers: { "X-CSRFToken": csrf } });
      if (refresh.ok) return request<T>(path, init);
    }
    const body = await response.json().catch(() => null);
    const message = body ? Object.entries(body).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(", ") : typeof value === "string" ? value : JSON.stringify(value)}`).join(" · ") : `Request failed (${response.status})`;
    throw new Error(message || `Request failed (${response.status})`);
  }
  if (response.status === 204 || response.status === 205) return undefined as T;
  return response.json() as Promise<T>;
}

export type Profile = { id: number; username: string; email: string; role: string; is_staff: boolean; is_superuser: boolean; firm: { id: number; name: string } | null };
export type CaseRecord = {
  id: number; case_title: string; case_number: string; case_type: string; case_category: string; case_description: string;
  fir_number: string; fir_date: string | null; act: string; police_station: string; court_name: string; court_room: string;
  judge_name: string; district: string; village: string; client_name: string; party_name: string; opposite_advocate: string;
  filing_date: string | null; next_hearing_date: string | null; case_priority: string; case_status: string; internal_notes: string;
  firm: number; created_at: string; updated_at: string;
  assigned_to: number | null; assigned_to_username: string | null; assigned_to_role: string | null;
};
export type CasePayload = Omit<CaseRecord, "id" | "created_at" | "updated_at" | "firm" | "assigned_to" | "assigned_to_username" | "assigned_to_role"> & { firm?: number; assigned_to?: number | null };
export type Summary = { total_cases: number; open_cases: number; in_progress_cases: number; closed_cases: number; hearings_today: number };
export type CaseDocument = { id: number; file_name: string; document_name: string; uploaded_at: string; download_url: string };
export type CaseSummaryRecord = { id: number; case: number; hearing_date: string; title: string; summary: string; created_by_username: string; created_at: string; updated_at: string };
export type TeamMember = { id: number; username: string; email: string; role: string; is_active: boolean; date_joined: string };
type Page<T> = T[] | { results: T[]; count?: number; next?: string | null };
const list = <T,>(data: Page<T>) => Array.isArray(data) ? data : data.results;

export const api = {
  csrf: fetchCsrf,
  login: async (username: string, password: string) => { await api.csrf(); return request<{ user: Profile }>("/users/login/", { method: "POST", body: JSON.stringify({ username, password }) }); },
  logout: () => request<void>("/users/logout/", { method: "POST", body: JSON.stringify({}) }),
  profile: () => request<Profile>("/users/profile/"),
  team: async () => list(await request<Page<TeamMember>>("/users/team/")),
  createTeamMember: (data: { username: string; email: string; password: string; role: string }) => request<TeamMember>("/users/team/", { method: "POST", body: JSON.stringify(data) }),
  resetTeamMemberPassword: (id: number, data: { password: string; password_confirmation: string }) => request<{ detail: string }>(`/users/team/${id}/reset-password/`, { method: "POST", body: JSON.stringify(data) }),
  cases: async () => list(await request<Page<CaseRecord>>("/case/registernewcase/")),
  today: async () => list(await request<Page<CaseRecord>>("/case/registernewcase/today/")),
  summary: () => request<Summary>("/case/registernewcase/summary/"),
  case: (id: number) => request<CaseRecord>(`/case/registernewcase/${id}/`),
  createCase: (data: CasePayload) => request<CaseRecord>("/case/registernewcase/", { method: "POST", body: JSON.stringify(data) }),
  updateCase: (id: number, data: Partial<CasePayload>) => request<CaseRecord>(`/case/registernewcase/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteCase: (id: number) => request<void>(`/case/registernewcase/${id}/`, { method: "DELETE" }),
  documents: (id: number) => request<CaseDocument[]>(`/case/registernewcase/${id}/documents/`),
  uploadDocuments: (id: number, files: File[]) => { const body = new FormData(); files.forEach((file) => body.append("files", file)); return request<CaseDocument[]>(`/case/registernewcase/${id}/documents/`, { method: "POST", body }); },
  caseSummaries: (id: number) => request<CaseSummaryRecord[]>(`/case/case-summaries/?case=${id}`),
  createCaseSummary: (data: Pick<CaseSummaryRecord, "case" | "hearing_date" | "title" | "summary">) => request<CaseSummaryRecord>("/case/case-summaries/", { method: "POST", body: JSON.stringify(data) }),
  updateCaseSummary: (id: number, data: Partial<Pick<CaseSummaryRecord, "hearing_date" | "title" | "summary">>) => request<CaseSummaryRecord>(`/case/case-summaries/${id}/`, { method: "PATCH", body: JSON.stringify(data) }),
  deleteCaseSummary: (id: number) => request<void>(`/case/case-summaries/${id}/`, { method: "DELETE" }),
};
