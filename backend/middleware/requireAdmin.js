const jwt = require('jsonwebtoken');
const mongoose = require('mongoose');
const Admin = require('../models/Admin');

/**
 * Allows media-team admins only.
 *
 * Member, CMS and admin tokens are all signed with the same JWT_SECRET, so a
 * valid signature says nothing about which kind of account is calling, and CMS
 * tokens carry `id` and `role` claims just as admin ones do. Looking the account
 * up in the Admin collection is what tells them apart. It also means a deleted
 * admin loses access at once rather than when their token expires.
 */
async function requireAdmin(req, res, next) {
    const token = req.header('Authorization')?.replace('Bearer ', '');
    if (!token) {
        return res.status(401).json({ success: false, message: 'No token, authorization denied' });
    }

    let decoded;
    try {
        decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
        return res.status(401).json({ success: false, message: 'Token is not valid' });
    }

    try {
        const admin = mongoose.isValidObjectId(decoded.id)
            ? await Admin.findById(decoded.id).select('username role')
            : null;
        if (!admin) {
            return res.status(403).json({ success: false, message: 'Admin access required' });
        }
        req.admin = { id: admin._id.toString(), username: admin.username, role: admin.role };
        next();
    } catch (error) {
        console.error('Admin auth error:', error);
        res.status(500).json({ success: false, message: 'Authentication failed' });
    }
}

// Use after requireAdmin, which sets req.admin.role from the database.
function superAdminOnly(req, res, next) {
    if (req.admin?.role !== 'super_admin') {
        return res.status(403).json({ success: false, message: 'Access denied — super admin only' });
    }
    next();
}

module.exports = requireAdmin;
module.exports.superAdminOnly = superAdminOnly;
