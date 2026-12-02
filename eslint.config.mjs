import next from "eslint-config-next";
export default [
  ...next,
  { ignores: ["out/**", ".next/**", "production/**", "docs/**", "scripts/**", "tests/**", "playwright.config.ts"] },
  { rules: { "react-hooks/set-state-in-effect": "off", "react-hooks/refs": "off", "react-hooks/immutability": "off" } },
];
