'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import { useAuth } from '@/components/auth-provider';

const nav = [
  { href: '/dashboard', label: 'Overview', glyph: '◫' },
  { href: '/dashboard/applications', label: 'Applications', glyph: '▦' },
  { href: '/dashboard/vendors', label: 'Vendors', glyph: '◈' },
  { href: '/dashboard/subscriptions', label: 'Subscriptions', glyph: '↻' },
  { href: '/dashboard/licenses', label: 'Licenses', glyph: '▤' },
  { href: '/dashboard/employees', label: 'Employees', glyph: '♙', admin: true },
  { href: '/dashboard/roles', label: 'Roles & access', glyph: '♢', admin: true },
  { href: '/dashboard/audit', label: 'Audit history', glyph: '☷', admin: true },
  { href: '/dashboard/settings', label: 'Organization settings', glyph: '⚙', admin: true },
  { href: '/dashboard/profile', label: 'My profile', glyph: '◉' },
];

export function AppShell({ children }: Readonly<{ children: React.ReactNode }>) {
  const { session, ready, signOut } = useAuth();
  const pathname = usePathname(); const router = useRouter();
  const [open, setOpen] = useState(false);
  useEffect(() => { if (ready && !session) router.replace('/login'); }, [ready, session, router]);
  useEffect(() => { const listener = () => router.replace('/login'); window.addEventListener('session-expired', listener); return () => window.removeEventListener('session-expired', listener); }, [router]);
  if (!ready || !session) return <div className="screen-state"><span className="spinner" /> Loading your workspace…</div>;
  const canAdmin = ['SUPER_ADMIN', 'ORGANIZATION_ADMIN'].includes(session.role);
  return <div className="app-shell">
    <aside className={`sidebar ${open ? 'sidebar-open' : ''}`}>
      <Link href="/dashboard" className="brand"><span className="brand-mark">N</span><span>northstar<small>SAAS CONTROL</small></span></Link>
      <div className="org-switch"><span className="org-avatar">{session.organization.name.slice(0, 1).toUpperCase()}</span><span><b>{session.organization.name}</b><small>Workspace</small></span><span className="chevron">⌄</span></div>
      <p className="nav-caption">WORKSPACE</p>
      <nav>{nav.filter((item) => !item.admin || canAdmin).map((item) => <Link key={item.href} href={item.href} onClick={() => setOpen(false)} className={`nav-link ${pathname === item.href ? 'active' : ''}`}><span className="nav-glyph">{item.glyph}</span>{item.label}</Link>)}</nav>
      <div className="sidebar-bottom"><div className="plan-card"><span className="plan-dot" /><span><b>Workspace overview</b><small>Manage your SaaS stack</small></span></div><button className="user-card" onClick={() => void signOut()}><span className="user-avatar">{session.user.displayName.slice(0, 1).toUpperCase()}</span><span className="user-copy"><b>{session.user.displayName}</b><small>{session.role.replaceAll('_', ' ').toLowerCase()}</small></span><span className="logout-mark">↪</span></button></div>
    </aside>
    {open && <button className="mobile-scrim" aria-label="Close navigation" onClick={() => setOpen(false)} />}
    <main className="main-area"><header className="topbar"><button className="menu-button" aria-label="Open navigation" onClick={() => setOpen(!open)}>☰</button><div className="breadcrumbs">Workspace <span>/</span> <b>{nav.find((item) => item.href === pathname)?.label ?? 'Overview'}</b></div><div className="topbar-right"><span className="secure-label"><i /> All systems operational</span><Link href="/dashboard/profile" className="top-avatar" title="Profile">{session.user.displayName.slice(0, 1).toUpperCase()}</Link></div></header><div className="page-content">{children}</div></main>
  </div>;
}
