import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'

const AppContext = createContext(null)
const PREFERENCES_KEY = 'linklens-preferences'

function readTheme() {
  let stored = null
  try {
    stored = localStorage.getItem(PREFERENCES_KEY)
  } catch {
    // Invalid or unavailable browser storage falls back to the system preference.
  }
  if (stored) {
    try {
      const preferences = JSON.parse(stored)
      const valid = preferences && typeof preferences === 'object' && !Array.isArray(preferences)
        && Object.keys(preferences).length === 1 && ['light', 'dark'].includes(preferences.theme)
      if (valid) return preferences.theme
    } catch {
      // Malformed JSON is discarded below.
    }
    try { localStorage.removeItem(PREFERENCES_KEY) } catch { /* Storage may be disabled. */ }
  }
  return window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'
}

export function AppProvider({ children }) {
  const [theme, setTheme] = useState(readTheme)
  const [history, setHistory] = useState([])

  useEffect(() => {
    try {
      localStorage.setItem(PREFERENCES_KEY, JSON.stringify({ theme }))
    } catch {
      // The selected theme still works for this visit if storage is disabled.
    }
  }, [theme])

  const toggleTheme = useCallback(() => setTheme(current => current === 'dark' ? 'light' : 'dark'), [])
  const addHistory = useCallback(item => {
    setHistory(items => [item, ...items.filter(entry => entry.value !== item.value)].slice(0, 6))
  }, [])
  const clearHistory = useCallback(() => setHistory([]), [])
  const value = useMemo(() => ({ theme, toggleTheme, history, addHistory, clearHistory }), [theme, toggleTheme, history, addHistory, clearHistory])

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

export function useAppContext() {
  const context = useContext(AppContext)
  if (!context) throw new Error('useAppContext должен использоваться внутри AppProvider')
  return context
}
