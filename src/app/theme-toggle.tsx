import { useSyncExternalStore } from "react";
import { defaultTheme, themeStorageKey, type Theme } from "./theme-preference";

function readTheme(): Theme {
  return document.documentElement.dataset.theme === "light" ? "light" : defaultTheme;
}

function subscribeToTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  function syncTheme(event: StorageEvent) {
    if (event.key === themeStorageKey || event.key === null) {
      document.documentElement.dataset.theme = event.newValue === "light" ? "light" : defaultTheme;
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
  const nextTheme = theme === "dark" ? "light" : "dark";
  const nextLabel = nextTheme === "light" ? "terang" : "gelap";

  return (
    <button className="button button-secondary theme-toggle" type="button"
      aria-label={`Gunakan tema ${nextLabel}`} onClick={() => setTheme(nextTheme)}>
      <span aria-hidden="true">{nextTheme === "light" ? "☀︎" : "☾"}</span> Tema {nextLabel}
    </button>
  );
}
