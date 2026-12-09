'use client';

import { useEffect, useMemo, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/components/auth-provider';
import { api, ApiError, type PageResult } from '@/lib/api';

interface RecordRow extends Record<string, unknown> { id?: string; name?: string; status?: string; category?: string; email?: string; displayName?: string; role?: string; planName?: string; costMinor?: number; currency?: string; totalSeats?: number; renewalDate?: string; user?: { id: string; email: string; displayName: string; status: string }; application?: { name?: string }; _count?: { assignments?: number } }
const titles: Record<string, { title: string; description: string; resource?: string; columns: string[]; createLabel: string }> = {
  applications: { title: 'Applications', description: 'Maintain your organization’s SaaS application inventory.', resource: 'applications', columns: ['name', 'category', 'status', 'vendorId'], createLabel: 'Add application' },
  vendors: { title: 'Vendors', description: 'Keep vendor contacts and relationships organized.', resource: 'vendors', columns: ['name', 'contactName', 'contactEmail', 'website'], createLabel: 'Add vendor' },
  subscriptions: { title: 'Subscriptions', description: 'Track plan details, costs, and renewal dates.', resource: 'subscriptions', columns: ['planName', 'application', 'billingCycle', 'costMinor', 'renewalDate', 'status'], createLabel: 'Add subscription' },
  licenses: { title: 'Licenses', description: 'Manage seat allocation and member assignments.', resource: 'licenses', columns: ['name', 'application', 'totalSeats', '_count'], createLabel: 'Add license' },
  employees: { title: 'Employees', description: 'Manage organization members and their roles.', resource: 'employees', columns: ['user', 'role', 'status'], createLabel: 'Add employee' },
};
const fields: Record<string, Array<{ name: string; label: string; type?: string; options?: string[]; required?: boolean }>> = {
  applications: [{ name: 'name', label: 'Application name', required: true }, { name: 'category', label: 'Category', required: true }, { name: 'description', label: 'Description' }, { name: 'website', label: 'Website URL', type: 'url' }, { name: 'vendorId', label: 'Vendor ID' }, { name: 'status', label: 'Status', options: ['ACTIVE', 'INACTIVE', 'RETIRED'] }],
  vendors: [{ name: 'name', label: 'Vendor name', required: true }, { name: 'website', label: 'Website URL', type: 'url' }, { name: 'contactName', label: 'Contact name' }, { name: 'contactEmail', label: 'Contact email', type: 'email' }, { name: 'contactPhone', label: 'Contact phone' }, { name: 'notes', label: 'Notes' }],
  subscriptions: [{ name: 'applicationId', label: 'Application ID', required: true }, { name: 'planName', label: 'Plan name', required: true }, { name: 'billingCycle', label: 'Billing cycle', options: ['MONTHLY', 'QUARTERLY', 'ANNUAL', 'CUSTOM'], required: true }, { name: 'costMinor', label: 'Cost (minor currency units)', type: 'number', required: true }, { name: 'currency', label: 'Currency (ISO code)', required: true }, { name: 'startDate', label: 'Start date', type: 'date', required: true }, { name: 'renewalDate', label: 'Renewal date', type: 'date' }, { name: 'status', label: 'Status', options: ['ACTIVE', 'EXPIRED', 'CANCELLED'] }],
  licenses: [{ name: 'applicationId', label: 'Application ID', required: true }, { name: 'name', label: 'License name', required: true }, { name: 'totalSeats', label: 'Total seats', type: 'number', required: true }],
  employees: [{ name: 'email', label: 'Existing account email', type: 'email', required: true }, { name: 'displayName', label: 'Display name', required: true }, { name: 'role', label: 'Organization role', options: ['EMPLOYEE', 'MANAGER', 'ORGANIZATION_ADMIN'] }],
};

function displayValue(row: RecordRow, column: string): string {
  if (column === 'user') return row.user ? `${row.user.displayName} · ${row.user.email}` : '—';
  if (column === 'application') return String(row.application?.name ?? '—');
  if (column === '_count') return String(row._count?.assignments ?? 0);
  if (column === 'costMinor') return `${((row.costMinor ?? 0) / 100).toFixed(2)} ${row.currency ?? ''}`;
  if (column === 'renewalDate' && row.renewalDate) return new Date(row.renewalDate).toLocaleDateString();
  const value = row[column]; return value === null || value === undefined || value === '' ? '—' : String(value).replaceAll('_', ' ');
}

function ManagerContent({ section }: { section: string }) {
  const { session } = useAuth(); const [result, setResult] = useState<PageResult<RecordRow> | null>(null); const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const [search, setSearch] = useState(''); const [dialog, setDialog] = useState(false); const [notice, setNotice] = useState(''); const config = titles[section];
  const canWrite = !!session && (section === 'employees' || section === 'vendors' ? ['SUPER_ADMIN', 'ORGANIZATION_ADMIN'].includes(session.role) : ['SUPER_ADMIN', 'ORGANIZATION_ADMIN', 'MANAGER'].includes(session.role));
  async function load() { if (!session || !config?.resource) return; setBusy(true); setError(''); try { setResult(await api.list<RecordRow>(session.organization.id, config.resource, { page: 1, pageSize: 50, search: search || undefined, sortOrder: 'asc' })); } catch (cause) { setError(cause instanceof ApiError ? cause.message : 'Could not load data.'); } finally { setBusy(false); } }
  useEffect(() => { void load(); }, [session, section]);
  const columns = useMemo(() => config?.columns ?? [], [config]);
  async function create(formData: FormData) {
    if (!session || !config?.resource) return;
    const body: Record<string, unknown> = {};
    for (const field of fields[section] ?? []) { const raw = String(formData.get(field.name) ?? '').trim(); if (raw !== '') body[field.name] = field.type === 'number' ? Number(raw) : raw; }
    setBusy(true); setError('');
    try { await api.create(session.organization.id, config.resource, body); setDialog(false); setNotice('Record created successfully.'); await load(); }
    catch (cause) { setError(cause instanceof ApiError ? cause.message : 'Could not create record.'); }
    finally { setBusy(false); }
  }
  async function remove(row: RecordRow) {
    if (!session || !config?.resource || !row.id || !window.confirm('Are you sure you want to remove this record?')) return;
    const id = section === 'employees' && row.user ? row.user.id : row.id;
    try { await api.remove(session.organization.id, config.resource, id); setNotice(section === 'employees' ? 'Member deactivated.' : 'Record removed.'); await load(); }
    catch (cause) { setError(cause instanceof ApiError ? cause.message : 'Could not remove record.'); }
  }
  if (!config) return <div className="state-card"><h2>Page not available</h2><p>This area is not configured.</p></div>;
  return <><div className="page-heading"><div><div className="eyebrow"><span /> WORKSPACE MANAGEMENT</div><h1>{config.title}</h1><p>{config.description}</p></div>{canWrite && <button className="button button-primary" onClick={() => { setError(''); setDialog(true); }}>＋ {config.createLabel}</button>}</div>
    {notice && <div className="toast" role="status">✓ {notice}<button onClick={() => setNotice('')} aria-label="Dismiss">×</button></div>}{error && <div className="inline-error" role="alert">{error}</div>}
    <section className="panel table-panel"><div className="table-toolbar"><div><b>{config.title} list</b><small>{result?.pagination.total ?? 0} records</small></div><div className="table-tools"><input aria-label="Search" placeholder={`Search ${config.title.toLowerCase()}…`} value={search} onChange={(event) => setSearch(event.target.value)} onKeyDown={(event) => { if (event.key === 'Enter') void load(); }} /><button className="button button-secondary button-sm" onClick={() => void load()}>Search</button></div></div>
    {busy && !result ? <div className="table-state"><span className="spinner" />Loading {config.title.toLowerCase()}…</div> : error && !result ? <div className="table-state">Unable to load records.</div> : result?.data.length ? <div className="table-scroll"><table><thead><tr>{columns.map((column) => <th key={column}>{column === '_count' ? 'Assigned' : column.replaceAll(/([A-Z])/g, ' $1').replaceAll('_', ' ')}</th>)}{canWrite && <th>Actions</th>}</tr></thead><tbody>{result.data.map((row, index) => <tr key={String(row.id ?? index)}>{columns.map((column) => <td key={column}>{column === 'status' ? <span className={`status-pill status-${String(row.status).toLowerCase()}`}>{displayValue(row, column)}</span> : displayValue(row, column)}</td>)}{canWrite && <td><button className="table-action" onClick={() => void remove(row)}>{section === 'employees' ? 'Deactivate' : 'Delete'}</button></td>}</tr>)}</tbody></table></div> : <div className="empty-state"><span>⌕</span><b>{search ? 'No matching records' : `No ${config.title.toLowerCase()} yet`}</b><p>{search ? 'Try another search term.' : canWrite ? `Add your first ${section.slice(0, -1)} to get started.` : 'Records will appear here when available.'}</p>{canWrite && !search && <button className="button button-secondary" onClick={() => setDialog(true)}>＋ {config.createLabel}</button>}</div>}
    {result && result.pagination.pages > 1 && <div className="pagination">Page {result.pagination.page} of {result.pagination.pages} <span>{result.pagination.total} total records</span></div>}</section>
    {dialog && <div className="modal-backdrop" role="presentation" onClick={(event) => { if (event.target === event.currentTarget) setDialog(false); }}><div className="modal" role="dialog" aria-modal="true" aria-labelledby="modal-title"><div className="modal-heading"><div><div className="eyebrow"><span /> NEW RECORD</div><h2 id="modal-title">{config.createLabel}</h2></div><button className="icon-button" onClick={() => setDialog(false)} aria-label="Close dialog">×</button></div><form action={create} className="modal-form">{(fields[section] ?? []).map((field) => <label key={field.name}>{field.label}{field.options ? <select name={field.name} defaultValue={field.name === 'status' ? field.options[0] : field.name === 'role' ? 'EMPLOYEE' : ''} required={field.required}>{field.options.map((option) => <option key={option} value={option}>{option.replaceAll('_', ' ')}</option>)}</select> : <input name={field.name} type={field.type ?? 'text'} required={field.required} min={field.type === 'number' ? 0 : undefined} />}</label>)}<div className="modal-actions"><button type="button" className="button button-secondary" onClick={() => setDialog(false)}>Cancel</button><button disabled={busy} className="button button-primary">{busy ? 'Saving…' : 'Save record'}</button></div></form></div></div>}
  </>;
}
export default function ManagementPage({ params }: { params: Promise<{ section: string }> }) { const [section, setSection] = useState(''); useEffect(() => { void params.then((value) => setSection(value.section)); }, [params]); return <AppShell><ManagerContent section={section} /></AppShell>; }
