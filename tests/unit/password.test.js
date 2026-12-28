// User menu «تغيير كلمة المرور» (2026-12-28): the rule shared by the dialog and POST /api/actions/shell/password.
import { describe, it, expect } from 'vitest'
import { PASSWORD_FIELD, passwordProblem } from '@/lib/domain/password'

describe('own password change', () => {
  it('accepts 8+ characters with a letter and a digit, confirmed, different from the current one', () => {
    expect(passwordProblem({ current: 'old-pass1', next: 'Nabdi2026', confirm: 'Nabdi2026' })).toBeNull()
    expect(passwordProblem({ current: 'x', next: 'نبضي12345', confirm: 'نبضي12345' })).toBeNull()
  })
  it('names the first problem and its field', () => {
    const cases = [
      [{ current: '', next: 'Nabdi2026', confirm: 'Nabdi2026' }, 'passwordCurrent', 'current'],
      [{ current: 'a', next: 'short1', confirm: 'short1' }, 'passwordWeak', 'next'],
      [{ current: 'a', next: 'onlyletters', confirm: 'onlyletters' }, 'passwordWeak', 'next'],
      [{ current: 'a', next: '12345678', confirm: '12345678' }, 'passwordWeak', 'next'],
      [{ current: 'a', next: 'Nabdi2026', confirm: 'Nabdi2027' }, 'passwordMismatch', 'confirm'],
      [{ current: 'Nabdi2026', next: 'Nabdi2026', confirm: 'Nabdi2026' }, 'passwordSame', 'next'],
      [undefined, 'passwordCurrent', 'current'],
    ]
    for (const [body, code, field] of cases) {
      expect(passwordProblem(body)).toBe(code)
      expect(PASSWORD_FIELD[code]).toBe(field)
    }
  })
})
