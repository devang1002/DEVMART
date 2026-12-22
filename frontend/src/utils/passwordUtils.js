/**
 * Password Strength Evaluation and Strong Password Generator Utility
 */

export const calculatePasswordStrength = (password = '') => {
  if (!password) {
    return {
      score: 0,
      label: 'Too short',
      color: '#94a3b8',
      percentage: 0,
      checks: {
        length: false,
        hasLower: false,
        hasUpper: false,
        hasNumber: false,
        hasSpecial: false
      }
    };
  }

  const checks = {
    length: password.length >= 8,
    hasLower: /[a-z]/.test(password),
    hasUpper: /[A-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecial: /[^A-Za-z0-9]/.test(password)
  };

  let score = 0;
  if (password.length >= 6) score += 1;
  if (checks.length) score += 1;
  if (checks.hasUpper && checks.hasLower) score += 1;
  if (checks.hasNumber) score += 1;
  if (checks.hasSpecial) score += 1;

  if (score <= 1) {
    return { score: 1, label: 'Weak', color: '#ef4444', percentage: 25, checks };
  } else if (score === 2 || score === 3) {
    return { score: 2, label: 'Fair', color: '#f59e0b', percentage: 55, checks };
  } else if (score === 4) {
    return { score: 3, label: 'Good', color: '#3b82f6', percentage: 80, checks };
  } else {
    return { score: 4, label: 'Strong', color: '#10b981', percentage: 100, checks };
  }
};

export const generateStrongPassword = () => {
  const charsLower = 'abcdefghjkmnpqrstuvwxyz';
  const charsUpper = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  const charsNumber = '23456789';
  const charsSpecial = '!@#$%&*';

  const getRandom = (str) => str[Math.floor(Math.random() * str.length)];

  let pass = [
    getRandom(charsUpper),
    getRandom(charsLower),
    getRandom(charsLower),
    getRandom(charsNumber),
    getRandom(charsNumber),
    getRandom(charsSpecial),
    getRandom(charsUpper),
    getRandom(charsLower),
    getRandom(charsSpecial),
    getRandom(charsNumber)
  ];

  // Shuffle
  return pass.sort(() => Math.random() - 0.5).join('');
};
