const asyncHandler = require('../utils/asyncHandler');
const ApiResponse = require('../utils/ApiResponse');
const User = require('../models/User');
const authService = require('../services/authService');
const { getRefreshCookieOptions } = require('../utils/tokenUtils');

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  res.cookie('wedora_refresh_token', result.refreshToken, getRefreshCookieOptions());
  res.status(201).json(
    new ApiResponse(
      201,
      {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
        ...(result.verificationTokenPreview
          ? { verificationTokenPreview: result.verificationTokenPreview }
          : {}),
      },
      'Account created successfully'
    )
  );
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  res.cookie('wedora_refresh_token', result.refreshToken, getRefreshCookieOptions());
  res.status(200).json(
    new ApiResponse(
      200,
      {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      'Logged in successfully'
    )
  );
});

const googleLogin = asyncHandler(async (req, res) => {
  const result = await authService.loginWithGoogle(req.body);
  res.cookie('wedora_refresh_token', result.refreshToken, getRefreshCookieOptions());
  res.status(200).json(
    new ApiResponse(
      200,
      {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      'Google authentication successful'
    )
  );
});

const refresh = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.wedora_refresh_token || req.body?.refreshToken;
  const result = await authService.refreshSession(incomingToken);
  res.cookie('wedora_refresh_token', result.refreshToken, getRefreshCookieOptions());
  res.status(200).json(
    new ApiResponse(
      200,
      {
        user: result.user,
        accessToken: result.accessToken,
        refreshToken: result.refreshToken,
      },
      'Session refreshed'
    )
  );
});

const logout = asyncHandler(async (req, res) => {
  const incomingToken = req.cookies?.wedora_refresh_token || req.body?.refreshToken;
  await authService.logoutSession(req.user?._id, incomingToken);
  res.clearCookie('wedora_refresh_token', { path: '/api/v1/auth' });
  res.status(200).json(new ApiResponse(200, null, 'Logged out successfully'));
});

const getMe = asyncHandler(async (req, res) => {
  res.status(200).json(new ApiResponse(200, { user: req.user.toJSON() }, 'Profile retrieved'));
});

const updateMe = asyncHandler(async (req, res) => {
  const updated = await User.findByIdAndUpdate(req.user._id, req.body, {
    new: true,
    runValidators: true,
  });
  res.status(200).json(new ApiResponse(200, { user: updated.toJSON() }, 'Profile updated'));
});

const verifyEmail = asyncHandler(async (req, res) => {
  const user = await authService.verifyEmailByToken(req.body.token);
  res.status(200).json(new ApiResponse(200, { user }, 'Email verified successfully'));
});

const forgotPassword = asyncHandler(async (req, res) => {
  const result = await authService.requestPasswordReset(req.body.email);
  res.status(200).json(
    new ApiResponse(
      200,
      result,
      'If an account exists for that email, reset instructions have been sent.'
    )
  );
});

const resetPassword = asyncHandler(async (req, res) => {
  await authService.resetPasswordByToken(req.body);
  res.status(200).json(new ApiResponse(200, null, 'Password reset successfully'));
});

module.exports = {
  register,
  login,
  googleLogin,
  refresh,
  logout,
  getMe,
  updateMe,
  verifyEmail,
  forgotPassword,
  resetPassword,
};
