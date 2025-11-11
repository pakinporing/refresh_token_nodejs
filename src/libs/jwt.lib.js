import jwt from 'jsonwebtoken';

export function signToken(payload, options = {}) {
  return jwt.sign(payload, process.env.ACCESS_SECRET, {
    algorithm: 'HS256',
    expiresIn: process.env.EXPIRES_IN_ACCESS_SECRET || '5m',
    ...options
  });
}

export function verifyToken(token) {
  return jwt.verify(token, process.env.ACCESS_SECRET);
}
