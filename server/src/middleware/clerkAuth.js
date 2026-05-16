const { requireAuth } = require('@clerk/express');

// Apply to any route that requires a signed-in user.
// Attaches req.auth.userId on success; returns 401 otherwise.
module.exports = requireAuth();
