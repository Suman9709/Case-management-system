import { useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link, useNavigate } from "react-router-dom";
import { Activity, BriefcaseBusiness, CalendarDays, ChevronLeft, ChevronRight, CirclePlus, Clock3, FileText, LogOut, Search, Trash2, Users, X } from "lucide-react";
import { api, type CasePayload, type CaseRecord, type TeamMember } from "@/lib/api";
import CaseForm from "@/components/ui/CaseForm";

const PAGE_SIZE = 10;
type SortField = "case_number" | "client_name" | "fir_number" | "next_hearing_date" | "case_title";
const dateLabel = (value: string | null) => value ? new Date(value).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }) : "Not scheduled";
const statusLabel = (value: string) => value.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function LawyerAdminDashboard() {
  const [today] = useState(() => new Date());
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [adding, setAdding] = useState(false);
  const [page, setPage] = useState(1);
  const [sort, setSort] = useState<SortField>("case_number");
  const [descending, setDescending] = useState(false);
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const cases = useQuery({ queryKey: ["cases"], queryFn: api.cases });
  const summary = useQuery({ queryKey: ["summary"], queryFn: api.summary });
  const hearings = useQuery({ queryKey: ["today"], queryFn: api.today });
  const create = useMutation({
    mutationFn: (data: CasePayload) => api.createCase(data),
    onSuccess: (record) => { void queryClient.invalidateQueries(); setAdding(false); navigate(`/cases/${record.id}`); },
  });
  const filtered = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();
    return (cases.data ?? []).filter((item) =>
      (status === "ALL" || item.case_status === status) && (!term ||
        [item.client_name, item.fir_number, item.case_number, item.case_title, item.court_name]
          .some((value) => value?.toLocaleLowerCase().includes(term))))
      .sort((a, b) => (a[sort] ?? "").localeCompare(b[sort] ?? "", undefined, { numeric: true, sensitivity: "base" }) * (descending ? -1 : 1));
  }, [cases.data, search, status, sort, descending]);
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const visibleCases = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const chooseSort = (field: SortField) => { setSort(field); setDescending(false); setPage(1); };
  const logout = useMutation({ mutationFn: api.logout, onSuccess: () => { queryClient.clear(); navigate("/", { replace: true }); } });

  return <div className="app-shell">
    <aside className="sidebar">
      <Link className="brand" to="/dashboard"><span className="brand-icon"><BriefcaseBusiness size={20} /></span><span className="brand-wordmark"><strong>LEXORA</strong><small>BY VELQO</small></span></Link>
      <div className="side-label">WORKSPACE</div>
      <Link className="side-link active" to="/dashboard"><Activity size={17} /> Overview</Link>
      <a className="side-link" href="#case-list"><FileText size={17} /> All cases</a>
      <a className="side-link" href="#hearings"><CalendarDays size={17} /> Hearings today</a>
      <div className="sidebar-bottom"><div className="avatar">{profile.data?.username.slice(0, 1).toUpperCase()}</div><div className="user-meta"><strong>{profile.data?.username}</strong><span>{profile.data?.firm?.name ?? profile.data?.role}</span></div><button className="icon-button" type="button" aria-label="Sign out" title="Sign out" disabled={logout.isPending} onClick={() => logout.mutate()}><LogOut size={17} /></button></div>
    </aside>
    <main className="main-content">
      <header className="topbar"><Link className="mobile-brand" to="/dashboard"><span className="brand-icon"><BriefcaseBusiness size={18} /></span><span className="brand-wordmark"><strong>LEXORA</strong><small>BY VELQO</small></span></Link><span className="crumb">Workspace <ChevronRight size={14} /> Overview</span><div className="topbar-right"><span className="today-label">{today.toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</span>{profile.data?.role === "FIRM_ADMIN" && <button className="button primary" onClick={() => setAdding(true)}><CirclePlus size={17} /> New case</button>}</div></header>
      <div className="content-wrap">
        {logout.isError && <div className="error-banner" role="alert">Could not sign out: {logout.error.message}<button type="button" onClick={() => logout.mutate()}>Retry</button></div>}
        <section className="welcome"><div><p className="eyebrow">YOUR PRACTICE AT A GLANCE</p><h1>{profile.data?.firm?.name ?? profile.data?.username ?? "Your workspace"}</h1><p className="muted">Here is what is happening across your casework today.</p></div><div className="welcome-mark"><BriefcaseBusiness size={29} /></div></section>
        {(cases.isError || summary.isError || hearings.isError) && <div className="error-banner">{(cases.error ?? summary.error ?? hearings.error)?.message}<button onClick={() => void queryClient.invalidateQueries()}>Retry</button></div>}
        <section className="stats-grid"><Stat icon={<BriefcaseBusiness />} label="Visible cases" value={summary.data?.total_cases} tone="blue" /><Stat icon={<Activity />} label="Open" value={summary.data?.open_cases} tone="green" /><Stat icon={<Clock3 />} label="In progress" value={summary.data?.in_progress_cases} tone="amber" /><Stat icon={<CalendarDays />} label="Hearings today" value={summary.data?.hearings_today} tone="purple" /></section>
        <section className="dashboard-grid">
          <div className="panel case-panel" id="case-list">
            <div className="panel-heading"><div><h2>Case register</h2><p className="muted">Search by client, FIR or case number.</p></div><span className="count-pill">{filtered.length} cases</span></div>
            <div className="table-tools"><label className="search-box"><Search size={16} /><input placeholder="Client name, FIR number or case number" value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} /></label><select className="filter-select" value={status} onChange={(event) => { setStatus(event.target.value); setPage(1); }}><option value="ALL">All statuses</option><option value="OPEN">Open</option><option value="IN_PROGRESS">In progress</option><option value="CLOSED">Closed</option></select><select className="filter-select" value={sort} onChange={(event) => chooseSort(event.target.value as SortField)} aria-label="Sort cases by"><option value="case_number">Sort: case number</option><option value="client_name">Sort: client name</option><option value="fir_number">Sort: FIR number</option><option value="case_title">Sort: title</option><option value="next_hearing_date">Sort: next hearing</option></select><button className="button secondary sort-direction" onClick={() => { setDescending(!descending); setPage(1); }}>{descending ? "Z-A" : "A-Z"}</button></div>
            {cases.isPending ? <div className="empty-state">Loading cases...</div> : visibleCases.length === 0 ? <div className="empty-state"><FileText size={27} /><strong>{search ? "No matching cases" : "No assigned cases yet"}</strong><span>{search ? "Try another search term." : profile.data?.role === "FIRM_ADMIN" ? "Add your first case to get your register started." : "Ask your firm admin to assign a case to you."}</span>{!search && profile.data?.role === "FIRM_ADMIN" && <button className="button secondary" onClick={() => setAdding(true)}>Add a case</button>}</div> : <div className="table-scroll"><table><thead><tr><SortableHeader label="CASE / CLIENT" field="case_number" sort={sort} onSort={chooseSort} /><SortableHeader label="FIR NUMBER" field="fir_number" sort={sort} onSort={chooseSort} /><th>ASSIGNED TO</th><th>COURT</th><th>TYPE</th><SortableHeader label="NEXT HEARING" field="next_hearing_date" sort={sort} onSort={chooseSort} /><th>STATUS</th><th>PRIORITY</th><th>ACTIONS</th></tr></thead><tbody>{visibleCases.map((record) => <CaseRow key={record.id} record={record} canDelete={profile.data?.role === "FIRM_ADMIN"} />)}</tbody></table></div>}
            {filtered.length > 0 && <div className="pagination"><span>Showing {(page - 1) * PAGE_SIZE + 1}-{Math.min(page * PAGE_SIZE, filtered.length)} of {filtered.length}</span><div><button className="button secondary page-button" aria-label="Previous page" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15} /></button><span className="page-number">Page {page} of {pageCount}</span><button className="button secondary page-button" aria-label="Next page" disabled={page >= pageCount} onClick={() => setPage(page + 1)}><ChevronRight size={15} /></button></div></div>}
          </div>
          <div className="panel hearings-panel" id="hearings"><div className="panel-heading"><div><h2>Today's hearings</h2><p className="muted">Your upcoming court schedule</p></div><span className="calendar-icon"><CalendarDays size={18} /></span></div>{hearings.isPending ? <div className="empty-small">Loading schedule...</div> : hearings.data?.length ? <div className="hearing-list">{hearings.data?.map((item) => <Link to={`/cases/${item.id}`} className="hearing-item" key={item.id}><span className="hearing-time">{item.next_hearing_date ? new Date(item.next_hearing_date).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "Today"}</span><span className="hearing-info"><strong>{item.case_title}</strong><small>{item.court_name} · {item.client_name}</small></span><ChevronRight size={16} /></Link>)}</div> : <div className="empty-small"><span className="quiet-icon"><CalendarDays size={20} /></span><strong>No hearings scheduled today</strong><span>Your day is clear.</span></div>}<div className="closed-note"><span>Closed matters</span><strong>{summary.data?.closed_cases ?? "-"}</strong></div></div>
        </section>
        <TeamManagement />
      </div>
    </main>
    {adding && <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) setAdding(false); }}><section className="modal-card"><header className="modal-heading"><div><h2>Create a case</h2><p className="muted">Enter the case details to add it to your register.</p></div><button className="icon-button" onClick={() => setAdding(false)} aria-label="Close"><X size={19} /></button></header><div className="modal-body"><CaseForm busy={create.isPending} onSubmit={(data) => create.mutateAsync(data).then(() => undefined)} />{create.isError && <div className="error-banner">{create.error?.message}</div>}</div></section></div>}
  </div>;
}

function SortableHeader({ label, field, sort, onSort }: { label: string; field: SortField; sort: SortField; onSort: (field: SortField) => void }) { return <th><button className="sort-header" onClick={() => onSort(field)}>{label}{sort === field && <span>sort</span>}</button></th>; }
function Stat({ icon, label, value, tone }: { icon: React.ReactNode; label: string; value?: number; tone: string }) { return <article className="stat-card"><span className={`stat-icon ${tone}`}>{icon}</span><div><span className="stat-label">{label}</span><strong>{value ?? "-"}</strong></div></article>; }
function CaseRow({ record, canDelete }: { record: CaseRecord; canDelete: boolean }) {
  const client = useQueryClient();
  const remove = useMutation({ mutationFn: () => api.deleteCase(record.id), onSuccess: () => { void client.invalidateQueries(); } });
  return <tr><td><Link className="case-link" to={`/cases/${record.id}`}><strong>{record.case_title}</strong><span>{record.case_number || "No case number"} · {record.client_name}</span></Link></td><td>{record.fir_number || "-"}</td><td>{record.assigned_to_username ?? "Unassigned"}<small className="cell-sub">{record.assigned_to_role ? statusLabel(record.assigned_to_role) : ""}</small></td><td>{record.court_name}<small className="cell-sub">{record.district}</small></td><td>{statusLabel(record.case_type)}</td><td>{dateLabel(record.next_hearing_date)}</td><td><span className={`status-badge ${record.case_status.toLowerCase()}`}>{statusLabel(record.case_status)}</span></td><td><span className={`priority ${record.case_priority.toLowerCase()}`}>{record.case_priority}</span></td><td><div className="row-actions"><Link className="row-open" to={`/cases/${record.id}`} aria-label={`View or edit ${record.case_title}`}><span>Open</span></Link>{canDelete && <button className="row-delete" disabled={remove.isPending} onClick={() => { if (window.confirm(`Delete ${record.case_title} and its documents?`)) remove.mutate(); }} aria-label={`Delete ${record.case_title}`}><Trash2 size={15} /></button>}</div>{remove.isError && <small className="inline-error">{remove.error?.message}</small>}</td></tr>;
}

function TeamManagement() {
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile });
  const client = useQueryClient();
  const team = useQuery({ queryKey: ["team"], queryFn: api.team, enabled: profile.data?.role === "FIRM_ADMIN" });
  const [open, setOpen] = useState(false);
  const [username, setUsername] = useState(""); const [email, setEmail] = useState(""); const [password, setPassword] = useState(""); const [role, setRole] = useState("JUNIOR_LAWYER");
  const create = useMutation({ mutationFn: api.createTeamMember, onSuccess: () => { void client.invalidateQueries({ queryKey: ["team"] }); setOpen(false); setUsername(""); setEmail(""); setPassword(""); setRole("JUNIOR_LAWYER"); } });
  if (profile.data?.role !== "FIRM_ADMIN") return null;
  return <section className="panel team-panel"><div className="panel-heading"><div><h2>Team members</h2><p className="muted">Create firm accounts and assign cases from their detail page.</p></div><button className="button secondary" onClick={() => setOpen(!open)}><Users size={15} />{open ? "Close" : "Add team member"}</button></div>
    {open && <form className="team-create-form" onSubmit={(event) => { event.preventDefault(); create.mutate({ username, email, password, role }); }}><label className="form-field">Username<input required autoComplete="off" value={username} onChange={(event) => setUsername(event.target.value)} /></label><label className="form-field">Email <span className="optional">optional</span><input type="email" value={email} onChange={(event) => setEmail(event.target.value)} /></label><label className="form-field">Role<select value={role} onChange={(event) => setRole(event.target.value)}><option value="JUNIOR_LAWYER">Junior lawyer</option><option value="ACCOUNTANT">Accountant</option><option value="LAWYER">Lawyer</option><option value="STAFF">Staff</option></select></label><label className="form-field">Temporary password<input type="password" required minLength={8} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} /></label><button className="button primary" disabled={create.isPending}>{create.isPending ? "Creating..." : "Create account"}</button>{create.isError && <div className="inline-error">{create.error?.message}</div>}</form>}
    {team.isPending ? <div className="empty-small">Loading team...</div> : team.isError ? <div className="inline-error">{team.error?.message}</div> : !team.data?.length ? <div className="empty-small"><strong>No team accounts yet</strong><span>Create an account for a junior lawyer or accountant.</span></div> : <div className="team-list">{team.data.filter((member) => member.role !== "FIRM_ADMIN").map((member) => <TeamMemberRow member={member} key={member.id} />)}</div>}
  </section>;
}

function TeamMemberRow({ member }: { member: TeamMember }) {
  const [open, setOpen] = useState(false);
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [updated, setUpdated] = useState(false);
  const reset = useMutation({
    mutationFn: () => api.resetTeamMemberPassword(member.id, { password, password_confirmation: confirmation }),
    onSuccess: () => { setPassword(""); setConfirmation(""); setOpen(false); setUpdated(true); },
  });
  const mismatch = confirmation.length > 0 && password !== confirmation;

  return <>
    <div className="team-member"><span className="avatar">{member.username.slice(0, 1).toUpperCase()}</span><span className="team-identity"><strong>{member.username}</strong><small>{member.email || "No email"}</small></span><span className="role-pill">{statusLabel(member.role)}</span><button className="button secondary team-reset-button" onClick={() => { const nextOpen = !open; setOpen(nextOpen); if (!nextOpen) { setPassword(""); setConfirmation(""); reset.reset(); } setUpdated(false); }}>{open ? "Cancel" : "Reset password"}</button></div>
    {open && <form className="team-password-form" onSubmit={(event) => { event.preventDefault(); reset.mutate(); }}><p>Set a new password for {member.username}, then share it with them securely.</p><label className="form-field">New password<input type="password" autoComplete="new-password" required minLength={8} value={password} onChange={(event) => setPassword(event.target.value)} /></label><label className="form-field">Confirm password<input type="password" autoComplete="new-password" required minLength={8} value={confirmation} onChange={(event) => setConfirmation(event.target.value)} /></label>{mismatch && <span className="inline-error">Passwords do not match.</span>}{reset.isError && <span className="inline-error">{reset.error.message}</span>}<button className="button primary" disabled={reset.isPending || mismatch}>{reset.isPending ? "Updating…" : "Update password"}</button></form>}
    {updated && <p className="team-password-success">Password updated for {member.username}.</p>}
  </>;
}
