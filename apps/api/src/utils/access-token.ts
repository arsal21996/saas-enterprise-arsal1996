import { SignJWT, jwtVerify } from 'jose';
import { env } from '../config/env.js';

const secret = new TextEncoder().encode(env.JWT_ACCESS_SECRET);

export interface AccessClaims {
  sub: string;
  organizationId: string;
  role: 'SUPER_ADMIN' | 'ORGANIZATION_ADMIN' | 'MANAGER' | 'EMPLOYEE';
}

export async function signAccessToken(claims: AccessClaims): Promise<string> {
  return new SignJWT({ organizationId: claims.organizationId, role: claims.role })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setSubject(claims.sub)
    .setIssuer('saas-enterprise-api')
    .setAudience('saas-enterprise-web')
    .setIssuedAt()
    .setExpirationTime(`${env.ACCESS_TOKEN_TTL_SECONDS}s`)
    .sign(secret);
}

export async function verifyAccessToken(token: string): Promise<AccessClaims> {
  const { payload } = await jwtVerify(token, secret, {
    algorithms: ['HS256'], issuer: 'saas-enterprise-api', audience: 'saas-enterprise-web',
  });
  if (typeof payload.sub !== 'string' || typeof payload.organizationId !== 'string' || typeof payload.role !== 'string') {
    throw new Error('Invalid access-token claims');
  }
  const allowed: AccessClaims['role'][] = ['SUPER_ADMIN', 'ORGANIZATION_ADMIN', 'MANAGER', 'EMPLOYEE'];
  if (!allowed.includes(payload.role as AccessClaims['role'])) throw new Error('Invalid access-token role');
  return { sub: payload.sub, organizationId: payload.organizationId, role: payload.role as AccessClaims['role'] };
}
