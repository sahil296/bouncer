function notFound(req, res) {
  res.status(404).render('error', { status: 404, message: 'Page not found' });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  console.error(err);
  res.status(err.status || 500).render('error', { status: err.status || 500, message: 'Something went wrong' });
}

module.exports = { notFound, errorHandler };
