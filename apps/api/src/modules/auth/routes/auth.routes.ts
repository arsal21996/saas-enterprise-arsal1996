import { Router } from 'express';
import { requireAuthentication } from '../../../middleware/authentication.js';
import { changePassword, currentUser, login, logout, refresh, register } from '../controllers/auth.controller.js';

export const authRouter = Router();
authRouter.post('/register', register);
authRouter.post('/login', login);
authRouter.post('/refresh', refresh);
authRouter.post('/logout', logout);
authRouter.get('/me', requireAuthentication, currentUser);
authRouter.post('/password', requireAuthentication, changePassword);
