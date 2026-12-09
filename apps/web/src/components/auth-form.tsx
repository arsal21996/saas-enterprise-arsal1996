'use client';

import Link from 'next/link';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/components/auth-provider';
import { api, ApiError } from '@/lib/api';

export function AuthForm({ mode }: { mode: 'login' | 'register' }) {
  const registering = mode === 'register'; const { acceptSession } = useAuth(); const router = useRouter();
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false);
  async function submit(formData: FormData) {
    setBusy(true); setError('');
    try {
      const email = String(formData.get('email') ?? '').trim(); const password = String(formData.get('password') ?? '');
      const result = registering
        ? await api.register({ organizationName: String(formData.get('organizationName') ?? '').trim(), organizationSlug: String(formData.get('organizationSlug') ?? '').trim().toLowerCase(), displayName: String(formData.get('displayName') ?? '').trim(), email, password })
        : await api.login({ email, password, ...(String(formData.get('organizationId') ?? '').trim() ? { organizationId: String(formData.get('organizationId')) } : {}) });
      acceptSession(result); router.replace('/dashboard');
    } catch (caught) { setError(caught instanceof ApiError ? caught.message : 'Unable to connect. Check the API and try again.'); }
    finally { setBusy(false); }
  }
  return <div className="auth-layout"><section className="auth-aside"><Link href="/login" className="brand brand-light"><span className="brand-mark">N</span><span>northstar<small>SAAS CONTROL</small></span></Link><div className="auth-aside-copy"><div className="eyebrow light-eyebrow"><span /> SAAS OPERATIONS, SIMPLIFIED</div><h1>Your software<br />stack, <em>in focus.</em></h1><p>One clear view of every application, contract, license, and team member across your organization.</p><div className="auth-art"><div className="art-window"><div className="art-head"><span /><span /><span /></div><div className="art-chart"><div className="chart-lines"><i /><i /><i /><i /></div><div className="chart-bars"><b /><b /><b /><b /><b /><b /><b /></div></div><div className="art-stats"><span /><span /><span /></div></div><div className="floating-card"><span>↗</span><b>Renewals organized</b><small>Stay ahead of every date</small></div></div></div><small className="aside-foot">© 2026 Northstar Systems</small></section><section className="auth-main"><div className="auth-box"><div className="mobile-brand"><span className="brand-mark">N</span> northstar</div><span className="form-kicker">{registering ? 'GET STARTED' : 'WELCOME BACK'}</span><h2>{registering ? 'Create your workspace' : 'Sign in to your account'}</h2><p className="muted">{registering ? 'Set up your organization and admin account.' : 'Enter your details to continue to your workspace.'}</p><form action={submit} className="form-stack">{registering && <><label>Organization name<input required name="organizationName" minLength={2} maxLength={120} placeholder="Acme Corporation" /></label><label>Workspace URL slug<input required name="organizationSlug" pattern="[a-z0-9]+(?:-[a-z0-9]+)*" maxLength={80} placeholder="acme-corporation" /><small className="field-hint">Lowercase letters, numbers, and hyphens.</small></label><label>Your name<input required name="displayName" minLength={1} maxLength={160} placeholder="Alex Morgan" /></label></>}
<label>Work email<input required type="email" name="email" maxLength={320} placeholder="you@company.com" autoComplete="email" /></label>{!registering && <label>Organization ID <span className="optional">Optional</span><input name="organizationId" placeholder="Only needed for multiple workspaces" /></label>}<label>Password<input required type="password" name="password" minLength={registering ? 12 : 1} maxLength={128} autoComplete={registering ? 'new-password' : 'current-password'} placeholder={registering ? 'At least 12 characters' : 'Enter your password'} /></label>{error && <div role="alert" className="inline-error">{error}</div>}<button disabled={busy} className="button button-primary button-wide">{busy ? 'Please wait…' : registering ? 'Create workspace' : 'Sign in'} <span>→</span></button></form><p className="auth-switch">{registering ? 'Already have an account?' : 'New to Northstar?'} <Link href={registering ? '/login' : '/register'}>{registering ? 'Sign in' : 'Create a workspace'}</Link></p><p className="auth-legal">By continuing, you agree to keep your organization’s data secure.</p></div></section></div>;
}
