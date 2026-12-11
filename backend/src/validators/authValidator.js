const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function registrationError({ name, email, password }) {
  if (typeof name !== 'string' || !name.trim()) {
    return 'Name is required.';
  }

  if (typeof email !== 'string' || !emailPattern.test(email)) {
    return 'A valid email is required.';
  }

  if (typeof password !== 'string' || password.length < 8) {
    return 'Password must be at least 8 characters.';
  }

  return null;
}

function loginError({ email, password }) {
  if (typeof email !== 'string' || !emailPattern.test(email) || typeof password !== 'string' || !password) {
    return 'Email and password are required.';
  }

  return null;
}

module.exports = { registrationError, loginError };
