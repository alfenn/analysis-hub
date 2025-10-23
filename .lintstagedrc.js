module.exports = {
  // TypeScript and JavaScript files
  "*.{js,jsx,ts,tsx,mjs,cjs}": ["prettier --write", "eslint --fix"],

  // JSON, Markdown, CSS, and other files
  "*.{json,md,mdx,css,html,yml,yaml}": ["prettier --write"],
};
