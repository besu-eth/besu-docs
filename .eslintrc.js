module.exports = {
  ignorePatterns: [
    // Javadoc fetched at build time, not part of the TypeScript project.
    "static/plugins/**",
  ],
  extends: ["plugin:@docusaurus/recommended"],
  parser: "@typescript-eslint/parser",
  parserOptions: {
    ecmaVersion: "latest",
    sourceType: "module",
    ecmaFeatures: {
      jsx: true,
    },
    project: ["./tsconfig.json"],
  },
  rules: {
    "@docusaurus/no-untranslated-text": 0,
  },
};
