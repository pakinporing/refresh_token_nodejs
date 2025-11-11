import jwt from 'jsonwebtoken';
import bcrypt from 'bcryptjs';
import { prisma } from '../configs/prisma.config.js';
import { UAParser } from 'ua-parser-js';
import { v4 as uuidv4 } from 'uuid';
import createHttpError from 'http-errors';
import { signToken } from '../libs/jwt.lib.js';
import { getDevice } from '../utils/get-device.js';

export const authController = {
  async register(req, res, next) {
    const { email, password } = req.body;
    const user = await prisma.user.findUnique({ where: { email } });

    if (user) {
      next(createHttpError(400, 'Email already in use'));
    }

    const hashPassword = await bcrypt.hash(password, 12);

    await prisma.user.create({
      data: {
        email,
        password: hashPassword
      }
    });

    res.status(201).json({ message: 'user created' });
  },

  async login(req, res, next) {
    const { email, password } = req.body;

    let deviceType = getDevice(req);

    if (!email || !password)
      return next(createHttpError(400, 'Email and password are required'));

    // ตรวจสอบว่า email มีอยู่ใน DB หรือไม่
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      next(createHttpError(400, 'Invalid credentials'));
      return;
    }

    const userToken = await prisma.refreshToken.findMany({
      where: {
        userId: user.id,
        device: deviceType,
        expiresAt: {
          gt: new Date() // เลือกเฉพาะ token ที่หมดอายุมากกว่าเวลาปัจจุบัน
        }
      }
    });

    if (userToken.length > 0) {
      // ถ้ามีอยู่แล้ว → จะเลือกได้ 2 ทาง
      // 1. return error: "คุณล็อกอินบนอุปกรณ์นี้แล้ว"
      return res
        .status(400)
        .json({ message: 'You are already logged in on this device' });
      // 2. ลบ token เก่าแล้วสร้างใหม่

      // await prisma.refreshToken.delete({
      //   where: { id: userToken.id }
      // });
    }

    // ตรวจรหัสผ่าน
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      next(createHttpError(400, 'Invalid credentials'));
      return;
    }

    // สร้าง access และ refresh token
    const accessToken = signToken({ userId: user.id });

    const refreshToken = uuidv4();

    await prisma.refreshToken.create({
      data: {
        token: refreshToken,
        userId: user.id,
        device: deviceType,

        expiresAt: new Date(Date.now() + 60 * 1000 * 2) // 1 นาที
      }
    });

    res.cookie('refreshToken', refreshToken, {
      httpOnly: true,
      sameSite: 'strict',
      secure: true,
      maxAge: 60 * 24 * 60 * 60 * 1000
    });

    // ส่ง access token กลับใน body
    res.json({ accessToken });
  },

  async refresh(req, res, next) {
    const oldToken = req.cookies.refreshToken;

    if (!oldToken) {
      res.status(401).json({ message: 'No refresh token provided' });
      return;
    }

    const oldRefresh = await prisma.refreshToken.findFirst({
      where: {
        token: oldToken
      }
    });
    if (!oldRefresh) {
      res.status(401).json({ message: 'Refresh token not found' });
      return;
    }
    if (new Date() > oldRefresh.expiresAt) {
      res.status(401).json({ message: 'Refresh token expired' });
      return;
    } else {
      // ลบ refresh token ตัวเก่า
      await prisma.refreshToken.delete({
        where: { id: oldRefresh.id }
      });
    }

    const newAccessToken = signToken({ userId: oldRefresh.userId });
    const newRefreshToken = uuidv4();

    let deviceType = getDevice(req);

    await prisma.refreshToken.create({
      data: {
        token: newRefreshToken,
        userId: oldRefresh.userId,
        device: deviceType,

        expiresAt: new Date(Date.now() + 60 * 1000 * 2) // 1 นาที
      }
    });
    res.cookie('refreshToken', newRefreshToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'strict',
      maxAge: 60 * 24 * 60 * 60 * 1000 // 60 วัน
    });
    res.status(200).json({ accessToken: newAccessToken });
  },

  async logout(req, res, next) {
    const { refreshToken } = req.cookies; // refreshToken ปัจจุบัน

    if (!refreshToken) {
      return res.status(400).json({ message: 'No refresh token provided' });
    }

    // หา refreshToken นั้นใน DB
    const tokenInDb = await prisma.refreshToken.findUnique({
      where: { token: refreshToken }
    });

    if (!tokenInDb) {
      return res.status(400).json({ message: 'Invalid refresh token' });
    }

    // ❌ ลบแค่ token ปัจจุบัน (อุปกรณ์นี้เท่านั้น)
    await prisma.refreshToken.delete({
      where: { token: refreshToken }
    });

    // clear cookie
    res.clearCookie('refreshToken');
    res.json({ message: 'Logged out from this device' });
  }
};
