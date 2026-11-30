export const themeOptions = [
  "light",
  "dark",
  "system",
] as const;
type Theme = (typeof themeOptions)[number];
const storageKey = "hades-checklist-theme";

export function readTheme(): Theme {
  try {
    const saved = localStorage.getItem(storageKey);
    return themeOptions.find((theme) => theme === saved) ?? "dark";
  } catch {
    return "dark";
  }
}

export function storeTheme(theme: Theme) {
  try {
    localStorage.setItem(storageKey, theme);
  } catch {
    // The theme can still change for the current session.
  }
}

export function applyTheme(dark: boolean) {
  const root = document.documentElement;
  root.classList.toggle("dark", dark);
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute(
      "content",
      getComputedStyle(root).getPropertyValue("--bg").trim(),
    );
}
