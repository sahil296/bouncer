// Makes the current user available to every view.
module.exports = (req, res, next) => {
  res.locals.currentUser = req.session && req.session.userId
    ? { id: req.session.userId, role: req.session.role, email: req.session.email }
    : null;
  next();
};
