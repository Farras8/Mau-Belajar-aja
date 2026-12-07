export type Theme = "dark" | "light";

export const defaultTheme: Theme = "light";
export const themeStorageKey = "ruang-skd:theme";

export function resolveTheme(value: string | null | undefined): Theme {
  return value === "light" || value === "dark" ? value : defaultTheme;
}

export const themeBootstrap = `
  try {
    const savedTheme = localStorage.getItem(${JSON.stringify(themeStorageKey)});
    if (savedTheme === "light" || savedTheme === "dark") document.documentElement.dataset.theme = savedTheme;
  } catch {}
`;
