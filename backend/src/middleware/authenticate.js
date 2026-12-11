const jwt = require('jsonwebtoken');

function authenticate(request, response, next) {
  const authorization = request.get('Authorization');

  if (!authorization || !authorization.startsWith('Bearer ')) {
    return response.status(401).json({ message: 'Authentication required.' });
  }

  const token = authorization.slice('Bearer '.length).trim();

  if (!token) {
    return response.status(401).json({ message: 'Authentication required.' });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    request.user = { id: payload.sub, role: payload.role };
    return next();
  } catch (error) {
    const message = error.name === 'TokenExpiredError' ? 'Token has expired.' : 'Invalid authentication token.';
    return response.status(401).json({ message });
  }
}

module.exports = { authenticate };
