import express from 'express';
import { feedController } from '../controllers/feed.controllers.js';
import { authMiddleware } from '../middlewares/auth.middleware.js';
const feedRouter = express.Router();

feedRouter.get('/following', feedController.getFollowingFeed);
feedRouter.get('/random', feedController.getRandomFeed);

export default feedRouter;
