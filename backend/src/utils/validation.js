const { isValidRegion } = require('./regions.js');

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function str(value) {
  return typeof value === 'string' ? value : '';
}

function normalizeEmail(email) {
  return str(email).trim().toLowerCase();
}

function checkEmail(email) {
  const value = normalizeEmail(email);
  if (!value) {
    return 'Email is required';
  }
  if (value.length > 254 || !EMAIL_RE.test(value)) {
    return 'Enter a valid email';
  }
  return null;
}

function checkPassword(password) {
  const value = str(password);
  if (!value) {
    return 'Password is required';
  }
  if (value.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (value.length > 64) {
    return 'Password must be at most 64 characters';
  }
  return null;
}

function checkConfirm(password, confirm) {
  if (!str(confirm)) {
    return 'Repeat the password';
  }
  if (password !== confirm) {
    return 'Passwords are different';
  }
  return null;
}

function checkName(name) {
  const value = str(name).trim();
  if (!value) {
    return 'Name is required';
  }
  if (value.length < 2 || value.length > 50) {
    return 'Name must be 2-50 characters long';
  }
  return null;
}

// removes fields without errors, null if nothing left
function result(errors) {
  const clean = Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg));
  return Object.keys(clean).length ? clean : null;
}

function validateRegister(body = {}) {
  return result({
    name: checkName(body.name),
    email: checkEmail(body.email),
    region: isValidRegion(body.region) ? null : 'Choose your region',
    password: checkPassword(body.password),
    password_confirm: checkConfirm(body.password, body.password_confirm),
  });
}

function validateLogin(body = {}) {
  return result({
    email: checkEmail(body.email),
    password: str(body.password) ? null : 'Password is required',
  });
}

function validateEmail(body = {}) {
  return result({ email: checkEmail(body.email) });
}

function validateNewPassword(body = {}) {
  return result({
    new_password: checkPassword(body.new_password),
    password_confirm: checkConfirm(body.new_password, body.password_confirm),
  });
}

module.exports = {
  normalizeEmail,
  validateRegister,
  validateLogin,
  validateEmail,
  validateNewPassword,
};
