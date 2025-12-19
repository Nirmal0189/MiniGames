const jwt = require('jsonwebtoken');

const JWT_SECRET = 'your-secret-key-change-this-in-production-12345';

// Middleware to verify JWT token
function authenticateToken(req, res, next) {
    // Get token from cookie or Authorization header
    const token = req.cookies.token ||
        (req.headers.authorization && req.headers.authorization.split(' ')[1]);

    if (!token) {
        return res.status(401).json({
            success: false,
            message: 'Access denied. No token provided.'
        });
    }

    try {
        const verified = jwt.verify(token, JWT_SECRET);
        req.user = verified;
        next();
    } catch (error) {
        res.status(403).json({
            success: false,
            message: 'Invalid or expired token.'
        });
    }
}

// Optional middleware - doesn't fail if no token
function optionalAuth(req, res, next) {
    const token = req.cookies.token ||
        (req.headers.authorization && req.headers.authorization.split(' ')[1]);

    if (token) {
        try {
            const verified = jwt.verify(token, JWT_SECRET);
            req.user = verified;
        } catch (error) {
            // Token invalid, but we don't fail - just continue without user
        }
    }
    next();
}

module.exports = {
    authenticateToken,
    optionalAuth,
    JWT_SECRET
};
