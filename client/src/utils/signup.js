import { passwordProblem } from './password.js';

// The server checks the same rules in server/src/routes/authRoutes.js.
const nameProblem = (value) => {
  const name = value.trim();
  if (!name) return 'Full name is required.';
  if ((name.match(/\p{L}/gu) || []).length < 2) return 'Enter your full name, using at least 2 letters.';
  if (!/^[\p{L}\p{M}\d .'’-]+$/u.test(name)) return 'Use only letters, numbers, spaces, hyphens, dots and apostrophes.';
  return name.length > 80 ? 'Use 80 characters or fewer.' : '';
};

export const emailProblem = (value) => {
  const email = value.trim();
  if (!email) return 'Email address is required.';
  return /^[^\s@]+@[^\s@]+\.[^\s@.]{2,}$/.test(email) ? '' : 'Enter a valid email address, such as you@example.com.';
};

const phoneProblem = (value) => {
  const phone = value.trim();
  if (!phone) return 'Phone or WhatsApp number is required.';
  if (!/^\+?[\d\s().-]+$/.test(phone)) return 'Use only digits, spaces, brackets, dots, hyphens and a leading +.';
  const digits = phone.replace(/\D/g, '').length;
  return digits < 7 || digits > 15 ? 'Enter a phone number with 7 to 15 digits.' : '';
};

const RULES = {
  name: (form) => nameProblem(form.name),
  email: (form) => emailProblem(form.email),
  phone: (form) => phoneProblem(form.phone),
  password: (form) => (form.password ? passwordProblem(form.password) : 'Password is required.'),
  confirmPassword: (form) => {
    if (!form.confirmPassword) return 'Please repeat your password.';
    return form.password === form.confirmPassword ? '' : 'Passwords do not match.';
  },
  accept: (form) => (form.accept ? '' : 'Please tick this box to continue.'),
};

// In the order the fields appear on the page.
export const SIGNUP_FIELDS = Object.keys(RULES);

export const signupProblem = (field, form) => RULES[field](form);
