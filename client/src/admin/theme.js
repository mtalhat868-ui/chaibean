// ChaiBean Shared Theme Management
// Enforces:
// 1. Light Mode is default on initial page open and on every page reload / refresh.
// 2. Active session theme synchronizes between Login and Dashboard when navigating.
// 3. User toggle updates DOM class, session storage, and notifies listeners.

const THEME_SESSION_KEY = "chaibean_session_theme";

export function applyThemeToDom(theme) {
  const root = document.documentElement;
  if (theme === "dark") {
    root.classList.add("dark");
  } else {
    root.classList.remove("dark");
  }
}

export function getInitialLoginTheme() {
  try {
    // Check if the current page load is a browser reload / refresh
    const navEntries = performance.getEntriesByType("navigation");
    const isReload = navEntries.length > 0 && navEntries[0].type === "reload";

    if (isReload) {
      // Requirement: "When the page is refreshed, return to Light Mode as the default initial state."
      sessionStorage.removeItem(THEME_SESSION_KEY);
      applyThemeToDom("light");
      return "light";
    }

    // If there is an active session theme (e.g. from logout or dashboard return during active session)
    const active = sessionStorage.getItem(THEME_SESSION_KEY);
    if (active === "dark" || active === "light") {
      applyThemeToDom(active);
      return active;
    }

    // Default on initial open is Light Mode
    applyThemeToDom("light");
    return "light";
  } catch {
    applyThemeToDom("light");
    return "light";
  }
}

export function getInitialDashboardTheme() {
  try {
    // When entering dashboard, use the session theme chosen on Login (or default to Light)
    const active = sessionStorage.getItem(THEME_SESSION_KEY);
    const theme = active === "dark" ? "dark" : "light";
    applyThemeToDom(theme);
    return theme;
  } catch {
    applyThemeToDom("light");
    return "light";
  }
}

export function setSessionTheme(theme) {
  try {
    sessionStorage.setItem(THEME_SESSION_KEY, theme);
  } catch {
    // Ignore storage issues
  }
  applyThemeToDom(theme);
  // Dispatch a custom event for instant cross-component synchronization
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent("chaibean-theme-change", { detail: { theme } }));
  }
}
