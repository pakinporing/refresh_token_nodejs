export const defaultErrorMiddleware = (err, req, res, next) => {
  console.error('Error :', err);
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';
  const details = err.details || null;

  res.status(statusCode).json({
    status: 'error',
    statusCode,
    message,
    details,
    path: req.originalUrl
  });
};
