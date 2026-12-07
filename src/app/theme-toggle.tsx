import { useSyncExternalStore } from "react";
import { defaultTheme, resolveTheme, themeStorageKey, type Theme } from "./theme-preference";

function readTheme(): Theme {
  return resolveTheme(document.documentElement.dataset.theme);
}

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  function syncTheme(event: StorageEvent) {
    if (event.key === themeStorageKey || event.key === null) {
      document.documentElement.dataset.theme = resolveTheme(event.newValue);
    }
  }

  window.addEventListener("storage", syncTheme);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", syncTheme);
  };
}

function setTheme(theme: Theme) {
  document.documentElement.dataset.theme = theme;
  try {
    window.localStorage.setItem(themeStorageKey, theme);
  } catch {
    return;
  }
}

export function ThemeToggle() {
  const theme = useSyncExternalStore(subscribeToTheme, readTheme, () => defaultTheme);
  const dark = theme === "dark";

  return (
    <button className="theme-toggle" type="button" role="switch" aria-label="Tema gelap"
      aria-checked={dark} onClick={() => setTheme(dark ? "light" : "dark")}>
      <span className="theme-sun" aria-hidden="true">☀︎</span>
      <span className="theme-moon" aria-hidden="true">☾</span>
    </button>
  );
}
