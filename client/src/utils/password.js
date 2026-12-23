export const PASSWORD_HINT = 'At least 10 characters, with upper case, lower case and a number';

// Matches the server's rule. Returns an error message, or '' when the password is fine.
export const passwordProblem = (value) => {
  if (value.length < 10 || !/[a-z]/.test(value) || !/[A-Z]/.test(value) || !/[0-9]/.test(value)) {
    return 'Use at least 10 characters, including upper case, lower case and a number.';
  }
  if (new TextEncoder().encode(value).length > 72) return 'Use 72 characters or fewer.';
  return '';
};
