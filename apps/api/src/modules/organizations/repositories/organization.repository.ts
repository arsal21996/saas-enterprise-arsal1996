import { prisma } from '../../../config/postgres.js';

export const organizationRepository = {
  findMemberOrganization(organizationId: string, userId: string) {
    return prisma.organization.findFirst({
      where: { id: organizationId, memberships: { some: { userId, status: 'ACTIVE' } } },
      select: { id: true, name: true, slug: true, createdAt: true },
    });
  },
  listOrganizationMembers(organizationId: string) {
    return prisma.membership.findMany({ where: { organizationId }, select: { user: { select: { id: true, email: true, displayName: true, status: true } }, role: true, status: true } });
  },
};
