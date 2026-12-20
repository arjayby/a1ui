/**
 * The GitHub themes, with the light theme's red, green and orange a shade darker and the dark theme's
 * comments a shade lighter. As published they reach 3.3 to 4.4:1 on the page, under the 4.5:1 small text
 * needs. Shared by the docs' own code blocks
 * and the ones rendered from source files.
 */
export const codeColors = {
  themes: { light: "github-light", dark: "github-dark" },
  colorReplacements: {
    // Comments, on the near-black page: 4.1:1 as published.
    "github-dark": { "#6a737d": "#8b949e" },
    "github-light": { "#d73a49": "#cf222e", "#22863a": "#1f7a35", "#e36209": "#b34700" },
  },
};
