// Own password change (user menu, every role; route POST /api/actions/shell/password). Pure, shared by the dialog and
// the route. Rule: 8+ characters with at least one letter and one digit, confirm matches, not the current one.
export const PASSWORD_MIN = 8

/** { current, next, confirm } → null or the first problem: passwordCurrent | passwordWeak | passwordMismatch | passwordSame. */
export function passwordProblem({ current, next, confirm } = {}) {
  const cur = typeof current === 'string' ? current : ''
  const nxt = typeof next === 'string' ? next : ''
  if (!cur) return 'passwordCurrent'
  if (nxt.length < PASSWORD_MIN || !/\p{L}/u.test(nxt) || !/\d/.test(nxt)) return 'passwordWeak'
  if (nxt !== confirm) return 'passwordMismatch'
  if (nxt === cur) return 'passwordSame'
  return null
}

/** The field a problem belongs to (dialog inline errors). */
export const PASSWORD_FIELD = { passwordCurrent: 'current', passwordWeak: 'next', passwordMismatch: 'confirm', passwordSame: 'next' }
