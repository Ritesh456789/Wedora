const crypto = require('crypto');
const jwt = require('jsonwebtoken');
const env = require('../config/env');

const hashToken = (token) =>
  crypto.createHash('sha256').update(String(token)).digest('hex');

const generateRandomToken = (bytes = 32) =>
  crypto.randomBytes(bytes).toString('hex');

const signAccessToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      role: user.role,
      email: user.email,
    },
    env.jwtAccessSecret,
    { expiresIn: env.jwtAccessExpiresIn }
  );

const signRefreshToken = (user) =>
  jwt.sign(
    {
      sub: user._id.toString(),
      jti: crypto.randomBytes(12).toString('hex'),
    },
    env.jwtRefreshSecret,
    { expiresIn: env.jwtRefreshExpiresIn }
  );

const verifyRefreshToken = (token) =>
  jwt.verify(token, env.jwtRefreshSecret);

const getRefreshCookieOptions = () => ({
  httpOnly: true,
  secure: env.nodeEnv === 'production',
  sameSite: env.nodeEnv === 'production' ? 'none' : 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/api/v1/auth',
});

module.exports = {
  hashToken,
  generateRandomToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  getRefreshCookieOptions,
};
