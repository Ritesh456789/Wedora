const { OAuth2Client } = require('google-auth-library');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const env = require('../config/env');
const { sendEmail } = require('./emailService');
const {
  hashToken,
  generateRandomToken,
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
} = require('../utils/tokenUtils');

const googleClient = env.googleClientId ? new OAuth2Client(env.googleClientId) : null;

const issueAuthSession = async (user) => {
  const accessToken = signAccessToken(user);
  const refreshToken = signRefreshToken(user);
  const refreshHash = hashToken(refreshToken);

  const validTokens = (user.refreshTokens || []).filter(
    (item) => item.expiresAt > new Date()
  );
  validTokens.push({
    tokenHash: refreshHash,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  });

  // Cap active refresh sessions per user to 5
  user.refreshTokens = validTokens.slice(-5);
  user.lastLoginAt = new Date();
  await user.save();

  return { accessToken, refreshToken, user: user.toJSON() };
};

const registerUser = async ({ name, email, password, phone, role }) => {
  const existing = await User.findOne({ email });
  if (existing) {
    throw new ApiError(409, 'An account with this email already exists');
  }

  const passwordHash = await User.hashPassword(password);
  const rawVerifyToken = generateRandomToken(24);

  const user = await User.create({
    name,
    email,
    phone,
    passwordHash,
    role,
    isEmailVerified: false,
    emailVerificationToken: hashToken(rawVerifyToken),
    emailVerificationExpires: new Date(Date.now() + 24 * 60 * 60 * 1000),
  });

  const verifyUrl = `${env.clientUrl}/verify-email?token=${rawVerifyToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Verify your Wedora account',
    html: `<p>Welcome to Wedora, ${user.name}!</p><p>Please verify your email by clicking <a href="${verifyUrl}">this link</a>.</p>`,
    text: `Welcome to Wedora! Verify your email: ${verifyUrl}`,
  });

  const session = await issueAuthSession(user);
  return {
    ...session,
    ...(env.nodeEnv !== 'production' ? { verificationTokenPreview: rawVerifyToken } : {}),
  };
};

const loginUser = async ({ email, password }) => {
  const user = await User.findOne({ email }).select('+passwordHash +refreshTokens');
  if (!user) {
    throw new ApiError(401, 'Invalid email or password');
  }
  if (user.isSuspended) {
    throw new ApiError(403, 'Your account has been suspended. Contact support.');
  }

  const isValid = await user.comparePassword(password);
  if (!isValid) {
    throw new ApiError(401, 'Invalid email or password');
  }

  return issueAuthSession(user);
};

const loginWithGoogle = async ({ idToken, role }) => {
  if (!googleClient || !env.googleClientId || env.googleClientId.startsWith('your_')) {
    throw new ApiError(
      501,
      'Google OAuth is not configured on this server. Set GOOGLE_CLIENT_ID to enable it.'
    );
  }

  let payload;
  try {
    const ticket = await googleClient.verifyIdToken({
      idToken,
      audience: env.googleClientId,
    });
    payload = ticket.getPayload();
  } catch (_err) {
    throw new ApiError(401, 'Invalid Google authentication token');
  }

  if (!payload?.email) {
    throw new ApiError(400, 'Google account did not provide an email address');
  }

  let user = await User.findOne({ email: payload.email.toLowerCase() }).select('+refreshTokens');
  if (!user) {
    user = await User.create({
      name: payload.name || payload.email.split('@')[0],
      email: payload.email.toLowerCase(),
      googleId: payload.sub,
      role,
      isEmailVerified: Boolean(payload.email_verified),
      avatar: { url: payload.picture || '', publicId: '' },
    });
  } else {
    if (user.isSuspended) {
      throw new ApiError(403, 'Your account has been suspended.');
    }
    if (!user.googleId) {
      user.googleId = payload.sub;
    }
    if (payload.email_verified) {
      user.isEmailVerified = true;
    }
  }

  return issueAuthSession(user);
};

const refreshSession = async (rawRefreshToken) => {
  if (!rawRefreshToken) {
    throw new ApiError(401, 'Refresh token missing');
  }

  let decoded;
  try {
    decoded = verifyRefreshToken(rawRefreshToken);
  } catch (_err) {
    throw new ApiError(401, 'Invalid or expired refresh token');
  }

  const user = await User.findById(decoded.sub).select('+refreshTokens');
  if (!user) {
    throw new ApiError(401, 'User no longer exists');
  }
  if (user.isSuspended) {
    throw new ApiError(403, 'Account is suspended');
  }

  const incomingHash = hashToken(rawRefreshToken);
  const matchingIndex = (user.refreshTokens || []).findIndex(
    (t) => t.tokenHash === incomingHash && t.expiresAt > new Date()
  );

  if (matchingIndex === -1) {
    // Possible token reuse: revoke all refresh tokens for safety
    user.refreshTokens = [];
    await user.save();
    throw new ApiError(401, 'Refresh token revoked or reused. Please sign in again.');
  }

  // Rotate refresh token: remove used token before issuing new pair
  user.refreshTokens.splice(matchingIndex, 1);
  return issueAuthSession(user);
};

const logoutSession = async (userId, rawRefreshToken) => {
  if (!userId) return;
  const user = await User.findById(userId).select('+refreshTokens');
  if (!user) return;
  if (rawRefreshToken) {
    const targetHash = hashToken(rawRefreshToken);
    user.refreshTokens = (user.refreshTokens || []).filter(
      (t) => t.tokenHash !== targetHash
    );
  } else {
    user.refreshTokens = [];
  }
  await user.save();
};

const verifyEmailByToken = async (rawToken) => {
  const tokenHash = hashToken(rawToken);
  const user = await User.findOne({
    emailVerificationToken: tokenHash,
    emailVerificationExpires: { $gt: new Date() },
  }).select('+emailVerificationToken +emailVerificationExpires');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired email verification token');
  }

  user.isEmailVerified = true;
  user.emailVerificationToken = undefined;
  user.emailVerificationExpires = undefined;
  await user.save();
  return user.toJSON();
};

const requestPasswordReset = async (email) => {
  const user = await User.findOne({ email });
  if (!user) {
    // Prevent email enumeration
    return { requested: true };
  }

  const rawResetToken = generateRandomToken(24);
  user.resetPasswordToken = hashToken(rawResetToken);
  user.resetPasswordExpires = new Date(Date.now() + 60 * 60 * 1000); // 1 hour
  await user.save();

  const resetUrl = `${env.clientUrl}/reset-password?token=${rawResetToken}`;
  await sendEmail({
    to: user.email,
    subject: 'Reset your Wedora password',
    html: `<p>Click <a href="${resetUrl}">here</a> to reset your password. Valid for 1 hour.</p>`,
    text: `Reset your password: ${resetUrl}`,
  });

  return {
    requested: true,
    ...(env.nodeEnv !== 'production' ? { resetTokenPreview: rawResetToken } : {}),
  };
};

const resetPasswordByToken = async ({ token, password }) => {
  const tokenHash = hashToken(token);
  const user = await User.findOne({
    resetPasswordToken: tokenHash,
    resetPasswordExpires: { $gt: new Date() },
  }).select('+resetPasswordToken +resetPasswordExpires +refreshTokens');

  if (!user) {
    throw new ApiError(400, 'Invalid or expired password reset token');
  }

  user.passwordHash = await User.hashPassword(password);
  user.resetPasswordToken = undefined;
  user.resetPasswordExpires = undefined;
  user.refreshTokens = [];
  await user.save();

  return { reset: true };
};

module.exports = {
  registerUser,
  loginUser,
  loginWithGoogle,
  refreshSession,
  logoutSession,
  verifyEmailByToken,
  requestPasswordReset,
  resetPasswordByToken,
};
