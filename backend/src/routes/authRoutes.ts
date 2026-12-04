import { Router } from 'express';
import {
  googleAuthController,
  googleConfigController,
  loginController,
  logoutController,
  meController,
  registerController,
} from '../controllers/authController.js';
import { requireAuth } from '../middleware/authMiddleware.js';
import { validateBody } from '../middleware/validateRequest.js';
import { GoogleAuthSchema, LoginSchema, RegisterSchema } from '../validators/authValidators.js';

export const authRouter = Router();

authRouter.post('/register', validateBody(RegisterSchema), registerController);
authRouter.post('/login', validateBody(LoginSchema), loginController);
authRouter.post('/google', validateBody(GoogleAuthSchema), googleAuthController);
authRouter.get('/google/config', googleConfigController);
authRouter.post('/logout', logoutController);
authRouter.get('/me', requireAuth, meController);
