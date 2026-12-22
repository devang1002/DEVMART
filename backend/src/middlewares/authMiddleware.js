const mongoose = require('mongoose');
const { verifyToken } = require('../utils/token');
const User = require('../models/User');
const { getDBStatus } = require('../config/db');
const dataStore = require('../utils/dataStore');

/**
 * Middleware to protect routes and verify JWT token
 */
const protect = async (req, res, next) => {
  let token = null;

  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    return res.status(401).json({
      success: false,
      error: 'Not authorized to access this route. Please provide a valid Bearer token.'
    });
  }

  const decoded = verifyToken(token);
  if (!decoded) {
    return res.status(401).json({
      success: false,
      error: 'Invalid or expired token. Please log in again.'
    });
  }

  try {
    let user = null;
    if (getDBStatus()) {
      if (mongoose.Types.ObjectId.isValid(decoded.id)) {
        user = await User.findById(decoded.id).catch(() => null);
      }
      if (!user) {
        user = await User.findOne({ $or: [{ id: decoded.id }, { email: decoded.email }] }).catch(() => null);
      }
    }
    
    // Resilient fallback if user not found in DB or DB in fallback mode
    if (!user) {
      const allUsers = dataStore.users || [];
      user = allUsers.find(u => (u._id && u._id.toString() === decoded.id) || u.id === decoded.id || u.email === decoded.email);
    }

    if (!user) {
      // Reconstitute minimal user object from decoded JWT token
      user = {
        _id: decoded.id,
        id: decoded.id,
        email: decoded.email,
        name: decoded.name || 'User',
        role: decoded.role || 'CUSTOMER',
        sellerId: decoded.sellerId || null,
        status: 'ACTIVE'
      };
    }

    if (user.status === 'SUSPENDED') {
      return res.status(403).json({
        success: false,
        error: 'Your account has been suspended. Please contact platform support.'
      });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(500).json({
      success: false,
      error: 'Authentication error: ' + error.message
    });
  }
};

/**
 * Role-Based Access Control (RBAC) middleware
 * @param  {...string} roles Allowed roles (e.g. 'ADMIN', 'SUPER_ADMIN', 'SELLER', 'CUSTOMER')
 */
const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json({ success: false, error: 'User not authenticated' });
    }

    // SUPER_ADMIN has god-mode access across all operations
    if (req.user.role === 'SUPER_ADMIN') {
      return next();
    }

    // Role aliases (e.g. ADMIN can access endpoints requiring CATALOG_ADMIN or FINANCE_ADMIN)
    const effectiveRoles = [...roles];
    if (roles.includes('CATALOG_ADMIN') || roles.includes('FINANCE_ADMIN')) {
      effectiveRoles.push('ADMIN');
    }

    if (!effectiveRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        error: `Forbidden: User role '${req.user.role}' is not authorized to access this resource`
      });
    }

    next();
  };
};

/**
 * Strict Seller Scoping Middleware (Section 4 & 6 of Master Prompt)
 * Enforces that a seller can ONLY read, update, or create resources under their own sellerId.
 * Admin can view any or specific seller.
 */
const requireSellerScope = (req, res, next) => {
  if (!req.user) {
    return res.status(401).json({ success: false, error: 'User not authenticated' });
  }

  // Admin / Super Admin bypasses isolation or can specify any target sellerId
  if (req.user.role === 'ADMIN' || req.user.role === 'SUPER_ADMIN') {
    return next();
  }

  if (req.user.role === 'SELLER') {
    const userSellerId = req.user.sellerId;
    if (!userSellerId) {
      return res.status(403).json({
        success: false,
        error: 'Seller account is not attached to any registered store.'
      });
    }

    // If request attempts to target another sellerId in query or body or params, block it!
    const targetSellerId = (req.params && req.params.sellerId) || (req.query && req.query.sellerId) || (req.body && req.body.sellerId);
    if (targetSellerId && targetSellerId !== userSellerId) {
      return res.status(403).json({
        success: false,
        error: 'Forbidden: You cannot access or modify records of another seller.'
      });
    }

    // Automatically enforce own sellerId
    req.sellerId = userSellerId;
    if (req.query) req.query.sellerId = userSellerId;
    if (req.body && typeof req.body === 'object') req.body.sellerId = userSellerId;

    return next();
  }

  return res.status(403).json({
    success: false,
    error: 'Access denied: Seller portal privileges required.'
  });
};

/**
 * Optional Authentication (attach user if token present, but don't block)
 */
const optionalAuth = async (req, res, next) => {
  let token = null;
  if (req.headers.authorization && req.headers.authorization.startsWith('Bearer')) {
    token = req.headers.authorization.split(' ')[1];
  }

  if (!token) {
    req.user = null;
    return next();
  }

  const decoded = verifyToken(token);
  if (decoded) {
    req.user = decoded;
  }
  next();
};

module.exports = {
  protect,
  authorize,
  requireSellerScope,
  optionalAuth
};
