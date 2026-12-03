export function formatMongooseValidationError(err) {
  const fields = {};
  for (const [key, detail] of Object.entries(err.errors || {})) {
    fields[key] = detail.message;
  }
  return fields;
}

export function errorHandler(err, _req, res, _next) {
  if (err?.name === 'ValidationError') {
    return res.status(400).json({
      message: 'Validation failed. Please check the highlighted fields.',
      fields: formatMongooseValidationError(err),
    });
  }

  if (err?.name === 'CastError') {
    return res.status(400).json({
      message: `Invalid identifier for ${err.path || 'record'}.`,
    });
  }

  if (err?.code === 11000) {
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    return res.status(409).json({
      message: `An account with this ${field} already exists.`,
      fields: { [field]: `This ${field} is already registered` },
    });
  }

  const status = err.statusCode || 500;
  const message =
    status >= 500
      ? 'Unexpected server error. Please try again shortly.'
      : err.message || 'Request failed';

  if (status >= 500 && process.env.NODE_ENV !== 'test') {
    console.error('[API Error]', err);
  }

  return res.status(status).json({ message });
}

