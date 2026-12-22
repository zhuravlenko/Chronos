const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function checkEmail(email) {
  const value = email.trim();
  if (!value) {
    return 'Email is required';
  }
  if (value.length > 254 || !EMAIL_RE.test(value)) {
    return 'Enter a valid email, e.g. name@mail.com';
  }
  return '';
}

function checkPassword(password) {
  if (!password) {
    return 'Password is required';
  }
  if (password.length < 8) {
    return 'Password must be at least 8 characters';
  }
  if (password.length > 64) {
    return 'Password must be at most 64 characters';
  }
  return '';
}

function checkConfirm(password, confirm) {
  if (!confirm) {
    return 'Repeat the password';
  }
  if (password !== confirm) {
    return 'Passwords are different';
  }
  return '';
}

function result(errors) {
  return Object.fromEntries(Object.entries(errors).filter(([, msg]) => msg));
}

export function validateRegister(form) {
  const name = form.name.trim();
  let nameError = '';
  if (!name) {
    nameError = 'Name is required';
  } else if (name.length < 2 || name.length > 50) {
    nameError = 'Name must be 2-50 characters long';
  }

  return result({
    name: nameError,
    email: checkEmail(form.email),
    region: form.region ? '' : 'Choose your region',
    password: checkPassword(form.password),
    password_confirm: checkConfirm(form.password, form.password_confirm),
  });
}

export function validateLogin(form) {
  return result({
    email: checkEmail(form.email),
    password: form.password ? '' : 'Password is required',
  });
}

export function validateEmail(form) {
  return result({ email: checkEmail(form.email) });
}

export function validateNewPassword(form) {
  return result({
    new_password: checkPassword(form.new_password),
    password_confirm: checkConfirm(form.new_password, form.password_confirm),
  });
}
