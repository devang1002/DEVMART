const jwt = require('jsonwebtoken');

const JWT_SECRET = process.env.JWT_SECRET || 'nexus_super_secret_jwt_key_development_2026';
const ACCESS_TOKEN_EXPIRE = process.env.JWT_EXPIRE || '2h';
const REFRESH_TOKEN_EXPIRE = process.env.JWT_REFRESH_EXPIRE || '7d';

/**
 * Generate Access and Refresh JWT Tokens
 */
const generateTokens = (user) => {
  const payload = {
    id: user._id ? user._id.toString() : user.id,
    email: user.email,
    name: user.name,
    role: user.role,
    sellerId: user.sellerId || null
  };

  const accessToken = jwt.sign(payload, JWT_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRE
  });

  const refreshToken = jwt.sign(
    { id: payload.id, role: payload.role },
    JWT_SECRET,
    { expiresIn: REFRESH_TOKEN_EXPIRE }
  );

  return { accessToken, refreshToken };
};

/**
 * Verify JWT token
 */
const verifyToken = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch (err) {
    return null;
  }
};

module.exports = {
  generateTokens,
  verifyToken,
  JWT_SECRET
};
