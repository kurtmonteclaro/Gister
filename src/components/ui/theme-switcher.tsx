"use client";

import { useSyncExternalStore } from "react";
import { SunMoon } from "lucide-react";
import { themes, themeKey, type Theme } from "@/lib/theme";

function getTheme(): Theme {
  const theme = document.documentElement.dataset.theme;
  return theme === "light" || theme === "dark" ? theme : "system";
}

function subscribe(update: () => void) {
  const syncStorage = (event: StorageEvent) => {
    if (event.key !== themeKey && event.key !== null) return;
    applyTheme(event.newValue);
    update();
  };
  window.addEventListener("storage", syncStorage);
  window.addEventListener("gister-theme-change", update);
  return () => {
    window.removeEventListener("storage", syncStorage);
    window.removeEventListener("gister-theme-change", update);
  };
}

function applyTheme(theme: string | null) {
  if (theme === "light" || theme === "dark")
    document.documentElement.dataset.theme = theme;
  else delete document.documentElement.dataset.theme;
}

export function setTheme(theme: Theme) {
  applyTheme(theme);
  try {
    if (theme === "system") localStorage.removeItem(themeKey);
    else localStorage.setItem(themeKey, theme);
  } catch {
    // The current document still supports theme changes when storage is unavailable.
  }
  window.dispatchEvent(new Event("gister-theme-change"));
}

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribe, getTheme, () => "system");
  return (
    <label className="theme-switcher">
      <SunMoon aria-hidden="true" size={16} />
      <span className="sr-only">Color theme</span>
      <select
        value={theme}
        onChange={(event) => setTheme(event.target.value as Theme)}
      >
        {themes.map((value) => (
          <option key={value} value={value}>
            {value[0]?.toUpperCase()}
            {value.slice(1)}
          </option>
        ))}
      </select>
    </label>
  );
}
