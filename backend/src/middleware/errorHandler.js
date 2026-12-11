function errorHandler(error, request, response, next) {
  if (response.headersSent) {
    return next(error);
  }

  const status = error.statusCode || 500;
  const message = status === 500 ? 'Internal server error.' : error.message;
  return response.status(status).json({ message });
}

module.exports = errorHandler;
