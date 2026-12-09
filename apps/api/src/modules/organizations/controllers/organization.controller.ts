import type { RequestHandler } from 'express';
import { AppError } from '../../../utils/errors.js';
import { organizationRepository } from '../repositories/organization.repository.js';

export const getOrganization: RequestHandler = async (request, response) => {
  const organizationId = request.params.organizationId;
  const auth = request.auth;
  if (!organizationId || !auth) throw new AppError('Organization not found', 404, 'NOT_FOUND');
  const organization = await organizationRepository.findMemberOrganization(organizationId, auth.sub);
  if (!organization) throw new AppError('Organization not found', 404, 'NOT_FOUND');
  response.json({ organization });
};

export const listOrganizationMembers: RequestHandler = async (request, response) => {
  const organizationId = request.params.organizationId;
  if (!organizationId) throw new AppError('Organization not found', 404, 'NOT_FOUND');
  response.json({ members: await organizationRepository.listOrganizationMembers(organizationId) });
};
