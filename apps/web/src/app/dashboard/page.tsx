'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/components/auth-provider';
import { api, ApiError } from '@/lib/api';

type Item = Record<string, unknown>;
type AuditItem = { action: string; resourceType: string; occurredAt: string; actorUserId: string | null; resourceId: string | null };
function arrayFrom<T>(value: unknown): T[] { return typeof value === 'object' && value !== null && 'data' in value && Array.isArray((value as { data: unknown }).data) ? (value as { data: T[] }).data : []; }
function fmtCurrency(minor: number, currency: string): string { try { return new Intl.NumberFormat(undefined, { style: 'currency', currency }).format(minor / 100); } catch { return `${(minor / 100).toFixed(2)} ${currency}`; } }

function DashboardContent() {
  const { session } = useAuth(); const [data, setData] = useState<{ apps: Item[]; employees: Item[]; subs: Item[]; licenses: Item[]; audit: AuditItem[] } | null>(null); const [error, setError] = useState('');
  useEffect(() => { if (!session) return; let active = true;
    Promise.all([
      api.list<Item>(session.organization.id, 'applications', { pageSize: 100 }),
      api.list<Item>(session.organization.id, 'employees', { pageSize: 100 }),
      api.list<Item>(session.organization.id, 'subscriptions', { pageSize: 100 }),
      api.list<Item>(session.organization.id, 'licenses', { pageSize: 100 }),
      api.audit<AuditItem>(session.organization.id, { pageSize: 6 }),
    ]).then(([apps, employees, subs, licenses, audit]) => { if (active) setData({ apps: arrayFrom(apps), employees: arrayFrom(employees), subs: arrayFrom(subs), licenses: arrayFrom(licenses), audit: arrayFrom(audit) }); })
      .catch((cause: unknown) => { if (active) setError(cause instanceof ApiError ? cause.message : 'Unable to load workspace data.'); });
    return () => { active = false; };
  }, [session]);
  if (!session) return null;
  if (error) return <div className="state-card state-error"><b>Dashboard data is unavailable</b><p>{error}</p><button className="button button-secondary" onClick={() => window.location.reload()}>Try again</button></div>;
  if (!data) return <div className="loading-panel"><span className="spinner" />Loading live organization data…</div>;
  const activeSubs = data.subs.filter((item) => item.status === 'ACTIVE');
  const assigned = data.licenses.reduce((sum, item) => sum + Number((item._count as { assignments?: number } | undefined)?.assignments ?? 0), 0);
  const allocation = data.licenses.reduce((sum, item) => sum + Number(item.totalSeats ?? 0), 0);
  const upcoming = activeSubs.filter((item) => typeof item.renewalDate === 'string' && new Date(item.renewalDate).getTime() >= Date.now() && new Date(item.renewalDate).getTime() <= Date.now() + 30 * 86400000).sort((a, b) => String(a.renewalDate).localeCompare(String(b.renewalDate))).slice(0, 5);
  const cost = activeSubs.reduce((sum, item) => sum + Number(item.costMinor ?? 0), 0);
  const currency = String(activeSubs[0]?.currency ?? 'USD');
  const metric = (label: string, value: string | number, note: string, icon: string, tone: string) => <div className="metric-card" key={label}><div className={`metric-icon ${tone}`}>{icon}</div><span className="metric-label">{label}</span><strong>{value}</strong><small>{note}</small></div>;
  return <><div className="page-heading"><div><div className="eyebrow"><span /> ORGANIZATION OVERVIEW</div><h1>Good to see you, {session.user.displayName.split(' ')[0]}</h1><p>Here’s what’s happening across {session.organization.name}.</p></div><Link href="/dashboard/applications" className="button button-primary">Manage stack <span>→</span></Link></div>
    <div className="metric-grid">{metric('Applications', data.apps.length, 'Tracked in your stack', '▦', 'violet')}{metric('Employees', data.employees.length, 'Active organization members', '♙', 'blue')}{metric('Active subscriptions', activeSubs.length, 'Across all applications', '↻', 'green')}{metric('License allocation', allocation, `${assigned} assigned seats`, '▤', 'amber')}</div>
    <div className="dashboard-grid"><section className="panel cost-panel"><div className="panel-heading"><div><h2>Subscription costs</h2><p>Current active contract value</p></div><span className="panel-chip">ACTIVE</span></div><div className="cost-total">{fmtCurrency(cost, currency)}<small>Recorded subscription total</small></div><div className="cost-bar"><span style={{ width: `${allocation ? Math.min(100, Math.round(assigned / allocation * 100)) : 0}%` }} /></div><div className="cost-foot"><span>License utilization</span><b>{allocation ? Math.round(assigned / allocation * 100) : 0}%</b></div><p className="data-note">Totals reflect the sum of subscription contract amounts; billing-cycle normalization is not yet available.</p></section>
    <section className="panel renewals-panel"><div className="panel-heading"><div><h2>Upcoming renewals</h2><p>Next 30 days</p></div><Link href="/dashboard/subscriptions" className="text-link">View all →</Link></div>{upcoming.length ? <div className="renewal-list">{upcoming.map((item) => <div className="renewal-row" key={String(item.id)}><div className="renewal-app-icon">↻</div><div className="renewal-copy"><b>{String(item.planName)}</b><small>{String((item.application as { name?: string } | undefined)?.name ?? 'Application')}</small></div><div className="renewal-date"><b>{new Date(String(item.renewalDate)).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}</b><small>{fmtCurrency(Number(item.costMinor), String(item.currency ?? 'USD'))}</small></div></div>)}</div> : <div className="empty-inline"><span>◷</span><b>No upcoming renewals</b><small>Subscriptions renewing within 30 days appear here.</small></div>}</section>
    <section className="panel activity-panel"><div className="panel-heading"><div><h2>Recent administrative activity</h2><p>Latest organization audit events</p></div><Link href="/dashboard/audit" className="text-link">Audit history →</Link></div>{data.audit.length ? <div className="activity-list">{data.audit.map((event, index) => <div className="activity-row" key={`${event.action}-${event.occurredAt}-${index}`}><span className="activity-dot" /><div><b>{event.action.replaceAll('.', ' ').replaceAll('_', ' ')}</b><small>{event.resourceType}{event.resourceId ? ` · ${event.resourceId.slice(0, 8)}` : ''}</small></div><time>{new Date(event.occurredAt).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</time></div>)}</div> : <div className="empty-inline"><span>☷</span><b>No activity recorded yet</b><small>Administrative events will appear here.</small></div>}</section>
    <section className="panel availability-panel"><div className="panel-heading"><div><h2>License availability</h2><p>Across your application portfolio</p></div><Link href="/dashboard/licenses" className="text-link">Manage licenses →</Link></div><div className="availability-numbers"><div><strong>{Math.max(0, allocation - assigned)}</strong><small>Available seats</small></div><div className="availability-divider" /><div><strong>{assigned}</strong><small>Assigned seats</small></div></div><div className="availability-track"><span style={{ width: `${allocation ? Math.min(100, assigned / allocation * 100) : 0}%` }} /></div><p className="data-note">Seat counts are calculated from active license assignments.</p></section></div>
  </>;
}
export default function DashboardPage() { return <AppShell><DashboardContent /></AppShell>; }
