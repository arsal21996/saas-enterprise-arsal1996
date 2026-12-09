'use client';

import { useEffect, useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/components/auth-provider';
import { api, ApiError } from '@/lib/api';

function SettingsContent() {
 const { session } = useAuth(); const [name, setName] = useState(''); const [slug, setSlug] = useState(''); const [status, setStatus] = useState(''); const [busy, setBusy] = useState(false); const [error, setError] = useState(''); const [saved, setSaved] = useState(false);
 useEffect(() => { if (!session) return; api.organization<{ name: string; slug: string; status: string }>(session.organization.id).then(({ organization }) => { setName(organization.name); setSlug(organization.slug); setStatus(organization.status); }).catch((cause: unknown) => setError(cause instanceof ApiError ? cause.message : 'Unable to load organization settings.')); }, [session]);
 async function submit(event: React.FormEvent<HTMLFormElement>) { event.preventDefault(); if (!session) return; setBusy(true); setError(''); setSaved(false); try { await api.updateOrganization(session.organization.id, { name, slug, status }); setSaved(true); } catch (cause) { setError(cause instanceof ApiError ? cause.message : 'Could not update settings.'); } finally { setBusy(false); } }
 return <><div className="page-heading"><div><div className="eyebrow"><span /> WORKSPACE PREFERENCES</div><h1>Organization settings</h1><p>Manage your organization identity and account status.</p></div></div><section className="panel settings-panel"><div className="panel-heading"><div><h2>Organization profile</h2><p>Changes apply to this organization only.</p></div></div><form className="settings-form" onSubmit={submit}><label>Organization name<input required maxLength={120} value={name} onChange={(event) => setName(event.target.value)} /></label><label>Organization slug<input required pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} value={slug} onChange={(event) => setSlug(event.target.value)} /><small className="field-hint">Lowercase letters, numbers, and hyphens.</small></label><label>Organization status<select value={status} onChange={(event) => setStatus(event.target.value)}><option value="ACTIVE">Active</option><option value="SUSPENDED">Suspended</option></select></label>{error && <div className="inline-error" role="alert">{error}</div>}{saved && <div className="success-message" role="status">Settings saved.</div>}<button disabled={busy} className="button button-primary">{busy ? 'Saving…' : 'Save changes'}</button></form></section></>;
}
export default function SettingsPage() { return <AppShell><SettingsContent /></AppShell>; }
