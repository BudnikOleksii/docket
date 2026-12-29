export const createPreferences = () => ({
  readTheme: () => window.localStorage.getItem('theme'),
  saveTheme: (theme: string) => {
    localStorage.setItem('theme', theme);
  },
});
