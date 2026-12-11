const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');

const User = require('../models/User');
const AppError = require('../utils/AppError');

function createToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN,
  });
}

async function register({ name, email, password }) {
  const passwordHash = await bcrypt.hash(password, 12);

  try {
    return await User.create({ name, email, password: passwordHash });
  } catch (error) {
    if (error.code === 11000) {
      throw new AppError('Email is already registered.', 409);
    }

    throw error;
  }
}

async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new AppError('Invalid email or password.', 401);
  }

  return { user, token: createToken(user) };
}

module.exports = { register, login };
