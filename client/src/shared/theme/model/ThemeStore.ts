import { create } from "zustand";

export type Theme = "light" | "dark";

const STORAGE_KEY = "pantry-theme";

const savedTheme = (): Theme | null => {
  try {
    const value = localStorage.getItem(STORAGE_KEY);
    return value === "light" || value === "dark" ? value : null;
  } catch {
    return null;
  }
};

const persistTheme = (theme: Theme) => {
  try {
    localStorage.setItem(STORAGE_KEY, theme);
  } catch {
    return;
  }
};

const initialTheme = (): Theme =>
  savedTheme() ?? (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");

const applyTheme = (theme: Theme) => {
  document.documentElement.dataset.theme = theme;
};

interface ThemeStore {
  theme: Theme;
  toggle: () => void;
}

export const useThemeStore = create<ThemeStore>((set, get) => ({
  theme: initialTheme(),

  toggle: () => {
    const theme: Theme = get().theme === "dark" ? "light" : "dark";
    applyTheme(theme);
    set({ theme });
    persistTheme(theme);
  },
}));

applyTheme(useThemeStore.getState().theme);
