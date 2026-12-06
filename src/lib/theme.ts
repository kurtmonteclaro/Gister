export const themes = ["system", "light", "dark"] as const;
export type Theme = (typeof themes)[number];
export const themeKey = "gister-theme";

// Apply only an allowlisted preference before the browser's first paint.
export const themeScript = `try{var theme=localStorage.getItem(${JSON.stringify(themeKey)});if(theme==="light"||theme==="dark")document.documentElement.dataset.theme=theme}catch{}`;
