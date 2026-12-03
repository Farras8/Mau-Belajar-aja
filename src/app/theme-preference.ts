export type Theme = "dark" | "light";

export const defaultTheme = "dark";
export const themeStorageKey = "ruang-skd:theme";

export const themeBootstrap = `
  try {
    const savedTheme = localStorage.getItem(${JSON.stringify(themeStorageKey)});
    if (savedTheme === "light") document.documentElement.dataset.theme = savedTheme;
  } catch {}
`;
