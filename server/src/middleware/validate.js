const AppError = require('../utils/AppError');

// validate(schema, 'body' | 'query') -> replaces req[source] with the parsed (typed, trimmed) data.
module.exports = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const details = {};
    result.error.issues.forEach((i) => {
      const key = i.path.join('.') || 'form';
      if (!details[key]) details[key] = i.message;
    });
    return next(new AppError(400, 'Validation failed', details));
  }
  // Express 4: req.query is a plain writable property
  req[source] = result.data;
  next();
};
