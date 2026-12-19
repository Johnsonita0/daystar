export const NEW_PASSWORD_REQUIREMENTS = 'At least 6 characters, including one uppercase letter, one number, and one special character.'
export const NEW_PASSWORD_PATTERN = '(?=.*[A-Z])(?=.*[0-9])(?=.*[^A-Za-z0-9\\s])'

export function validateNewPassword(password) {
  if (typeof password !== 'string' || password.length < 6 || password.length > 256) {
    return 'Your password must be 6 to 256 characters.'
  }
  if (!/[A-Z]/.test(password)) return 'Add at least one uppercase letter.'
  if (!/[0-9]/.test(password)) return 'Add at least one number.'
  if (!/[^A-Za-z0-9\s]/.test(password)) return 'Add at least one special character.'
  return ''
}
