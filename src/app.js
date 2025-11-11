import cookieParser from 'cookie-parser';
import 'dotenv/config';
import express from 'express';
import morgan from 'morgan';
import cors from 'cors';

import authRouter from './routes/auth.router.js';
import feedRouter from './routes/feed.router.js';
import { authMiddleware } from './middlewares/auth.middleware.js';
import { defaultErrorMiddleware } from './middlewares/error/default-error.middleware.js';
import { notFoundMiddleware } from './middlewares/notfound.middleware.js';
import { jwtErrorMiddleware } from './middlewares/error/jwt-error.middleware.js';

const app = express();

app.use(
  cors({
    // origin: 'http://localhost:5173', // frontend origin
    origin: true, // อนุญาตทุก origin
    credentials: true // อนุญาตให้ส่ง cookie
  })
);
app.use(cookieParser());
app.use(express.json());
app.use(morgan('dev'));

app.use('/api/auth', authRouter);
app.use('/api/feed', feedRouter);

app.get('/test-auth', authMiddleware, (req, res) => {
  res.status(200).json({ msg: 'ok' });
});

// not found middleware
app.use(notFoundMiddleware);

// Error handling middleware

app.use(jwtErrorMiddleware);

// Default error handler
app.use(defaultErrorMiddleware);

const PORT = process.env.PORT || 8101;
app.listen(PORT, () => console.log(`server is running on port: ${PORT}`));
