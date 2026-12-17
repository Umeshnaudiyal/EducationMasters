import { defineConfig, globalIgnores } from "eslint/config";
import reactPlugin from "eslint-plugin-react";
import hooksPlugin from "eslint-plugin-react-hooks";

let nextConfigs = [];
try {
  const nextVitals = await import("eslint-config-next/core-web-vitals");
  nextConfigs = nextVitals.default || [];
} catch {
  nextConfigs = [
    {
      files: ["**/*.{js,jsx,mjs,cjs}"],
      plugins: {
        react: reactPlugin,
        "react-hooks": hooksPlugin,
      },
      languageOptions: {
        parserOptions: {
          ecmaFeatures: { jsx: true },
          ecmaVersion: "latest",
          sourceType: "module",
        },
      },
      settings: {
        react: {
          version: "detect",
        },
      },
      rules: {
        ...reactPlugin.configs.recommended.rules,
        ...hooksPlugin.configs.recommended.rules,
        "react/react-in-jsx-scope": "off",
        "react/prop-types": "off",
        "react/jsx-uses-vars": "error",
        "react/jsx-uses-react": "off",
      },
    },
  ];
}

const eslintConfig = defineConfig([
  ...nextConfigs,
  {
    rules: {
      "react-hooks/set-state-in-effect": "warn",
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
