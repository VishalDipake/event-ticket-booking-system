const User = require('../models/User');
const { login, register } = require('../services/authService');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const safeUser = require('../utils/safeUser');
const { loginError, registrationError } = require('../validators/authValidator');

const registerUser = asyncHandler(async (request, response) => {
  const validationError = registrationError(request.body);

  if (validationError) {
    throw new AppError(validationError, 400);
  }

  const user = await register(request.body);
  response.status(201).json({ user: safeUser(user) });
});

const loginUser = asyncHandler(async (request, response) => {
  const validationError = loginError(request.body);

  if (validationError) {
    throw new AppError(validationError, 400);
  }

  const { user, token } = await login(request.body);
  response.status(200).json({ user: safeUser(user), token });
});

const getCurrentUser = asyncHandler(async (request, response) => {
  const user = await User.findById(request.user.id);

  if (!user) {
    throw new AppError('Authentication required.', 401);
  }

  response.status(200).json({ user: safeUser(user) });
});

module.exports = { registerUser, loginUser, getCurrentUser };
