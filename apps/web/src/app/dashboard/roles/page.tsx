'use client';

import { AppShell } from '@/components/app-shell';
import { useAuth } from '@/components/auth-provider';

const matrix = [
 { role: 'Super Admin', detail: 'Trusted platform-wide administrative access', access: 'Platform-level' },
 { role: 'Organization Admin', detail: 'Manage members, roles, settings, and organization records', access: 'Organization-scoped' },
 { role: 'Manager', detail: 'Manage applications, subscriptions, licenses, and assignments', access: 'Organization-scoped' },
 { role: 'Employee', detail: 'Read SaaS inventory permitted by backend routes', access: 'Organization-scoped' },
];
function RolesContent() { const { session } = useAuth(); return <><div className="page-heading"><div><div className="eyebrow"><span /> ACCESS CONTROL</div><h1>Roles & permissions</h1><p>Role capabilities enforced by the API for this workspace.</p></div></div><div className="notice-card"><span>ⓘ</span><p>Roles are assigned through employee management. This page documents the current backend authorization policy; permissions cannot be edited here because a custom role-management API is not yet available.</p></div><section className="panel table-panel"><div className="panel-heading roles-heading"><div><h2>Organization roles</h2><p>Your current role is <strong>{session?.role.replaceAll('_', ' ')}</strong>.</p></div></div><div className="role-grid">{matrix.map((item) => <article className="role-card" key={item.role}><div className="role-top"><span className="role-icon">♢</span><span className="panel-chip">{item.access}</span></div><h3>{item.role}</h3><p>{item.detail}</p></article>)}</div><div className="role-note"><b>Security model</b><p>Every API request independently verifies the authenticated role and organization context. Hiding UI controls is not used as an authorization boundary.</p></div></section></>; }
export default function RolesPage() { return <AppShell><RolesContent /></AppShell>; }
