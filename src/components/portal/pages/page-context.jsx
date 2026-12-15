'use client'

// What a page needs from the session on the client (Wave 1): the role (role-only actions → disabled + tooltip),
// the hidden modules (no link may lead into one) and the shell counts (tab counts). Provided by <ModuleGate> and the
// Dashboard. Outside a provider (e.g. a loading fallback before the session arrives) role is undefined = no gating yet.
import * as React from 'react'

const PageCtx = React.createContext({ role: undefined, hiddenModules: [], closingModules: [], counts: {} })

export function PageContextProvider({ value, children }) {
  return <PageCtx.Provider value={value}>{children}</PageCtx.Provider>
}

export function usePageContext() {
  return React.useContext(PageCtx)
}

/**
 * Wave 6 review M3: is `module` in «closing down» mode for the session scope (switched off, open items still running)?
 * Create controls use it to stay disabled with the module's `closingTip`.
 */
export function useModuleClosing(module) {
  const { closingModules = [] } = React.useContext(PageCtx)
  return closingModules.includes(module)
}
