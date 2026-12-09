import { prisma } from '../../../config/postgres.js';

export const authRepository = {
  findUserByEmail(email: string) {
    return prisma.user.findUnique({ where: { email }, include: { memberships: { where: { status: 'ACTIVE' }, include: { organization: true } } } });
  },
  findUserById(id: string) {
    return prisma.user.findUnique({ where: { id }, include: { memberships: { where: { status: 'ACTIVE' }, include: { organization: true } } } });
  },
  createRegistration(input: { email: string; displayName: string; passwordHash: string; organizationName: string; organizationSlug: string }) {
    return prisma.$transaction(async (transaction) => {
      const organization = await transaction.organization.create({ data: { name: input.organizationName, slug: input.organizationSlug } });
      const user = await transaction.user.create({ data: { email: input.email, displayName: input.displayName, passwordHash: input.passwordHash } });
      const membership = await transaction.membership.create({ data: { organizationId: organization.id, userId: user.id, role: 'ORGANIZATION_ADMIN' }, include: { organization: true } });
      return { user, membership };
    });
  },
  createRefreshToken(input: { tokenHash: string; familyId: string; userId: string; organizationId: string; expiresAt: Date }) {
    return prisma.refreshToken.create({ data: input });
  },
  findRefreshToken(tokenHash: string) {
    return prisma.refreshToken.findUnique({ where: { tokenHash }, include: { user: { include: { memberships: { where: { status: 'ACTIVE' }, include: { organization: true } } } } } });
  },
  async rotateRefreshToken(oldId: string, input: { tokenHash: string; familyId: string; userId: string; organizationId: string; expiresAt: Date }): Promise<boolean> {
    return prisma.$transaction(async (transaction) => {
      const updated = await transaction.refreshToken.updateMany({ where: { id: oldId, revokedAt: null, expiresAt: { gt: new Date() } }, data: { revokedAt: new Date() } });
      if (updated.count !== 1) return false;
      await transaction.refreshToken.create({ data: input });
      return true;
    });
  },
  revokeFamily(familyId: string) { return prisma.refreshToken.updateMany({ where: { familyId, revokedAt: null }, data: { revokedAt: new Date() } }); },
  revokeToken(id: string) { return prisma.refreshToken.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: new Date() } }); },
  changePassword(userId: string, passwordHash: string) {
    return prisma.$transaction([
      prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
      prisma.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } }),
    ]);
  },
  setAccountStatus(userId: string, status: 'ACTIVE' | 'SUSPENDED') {
    return prisma.$transaction(async (transaction) => {
      const user = await transaction.user.update({ where: { id: userId }, data: { status } });
      if (status === 'SUSPENDED') await transaction.refreshToken.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: new Date() } });
      return user;
    });
  },
  findMembership(organizationId: string, userId: string) {
    return prisma.membership.findUnique({ where: { organizationId_userId: { organizationId, userId } }, select: { role: true, status: true } });
  },
};
