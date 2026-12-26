/**
 * Refuses to start new online payments until they are switched on.
 *
 * Off unless ONLINE_GIVING_ENABLED is exactly 'true'. Only the routes that start
 * a payment use this: callbacks and status checks stay open so that any payment
 * already in progress can still settle.
 */
module.exports = function requireOnlineGiving(req, res, next) {
    if (process.env.ONLINE_GIVING_ENABLED === 'true') return next();
    res.status(503).json({ error: 'Online payments are not available yet. Please give by M-PESA paybill.' });
};
