// The user just picked a branch in the switcher (app-shell): a record page re-rendered by that switch must not open the
// record's old branch again (<RecordElsewhere>); the shell is already taking the user to the list.
let at = 0
export const markManualSwitch = () => {
  at = Date.now()
}
export const recentManualSwitch = (ms = 4000) => Date.now() - at < ms
