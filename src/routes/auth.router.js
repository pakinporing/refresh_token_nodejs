import express from 'express';
import { authController } from '../controllers/auth.controllers.js';
const authRouter = express.Router();

authRouter.post('/register', authController.register);
authRouter.post('/login', authController.login);
authRouter.get('/refresh', authController.refresh);
authRouter.delete('/logout', authController.logout);

export default authRouter;
