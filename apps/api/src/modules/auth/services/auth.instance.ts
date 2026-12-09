import { AuthService } from './auth.service.js';
import { authRepository } from '../repositories/auth.repository.js';

export const authService = new AuthService(authRepository);
