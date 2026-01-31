import js from "@eslint/js";
import tseslint from "typescript-eslint";
import prettierConfig from "eslint-config-prettier";
import importPlugin from "eslint-plugin-import";
import unusedImports from "eslint-plugin-unused-imports";

export default tseslint.config(
  js.configs.recommended,
  ...tseslint.configs.recommended,
  prettierConfig,
  {
    languageOptions: {
      globals: {
        process: "readonly",
        __dirname: "readonly",
        __filename: "readonly",
        Buffer: "readonly",
        console: "readonly",
      },
    },
    plugins: {
      import: importPlugin,
      "unused-imports": unusedImports,
    },
    rules: {
      // Unused imports são erro
      "unused-imports/no-unused-imports": "error",
      "unused-imports/no-unused-vars": [
        "warn",
        {
          vars: "all",
          varsIgnorePattern: "^_",
          args: "after-used",
          argsIgnorePattern: "^_",
        },
      ],

      // Ordenação de imports
      // "import/order": [
      //   "error",
      //   {
      //     groups: [
      //       "builtin", // Node.js built-in modules
      //       "external", // External packages
      //       "internal", // Internal modules
      //       ["parent", "sibling"], // Parent and sibling imports
      //       "index", // Index imports
      //       "object", // Object imports
      //       "type", // Type imports
      //     ],
      //     pathGroups: [
      //       {
      //         pattern: "@/**",
      //         group: "internal",
      //         position: "after",
      //       },
      //     ],
      //     "newlines-between": "always",
      //     alphabetize: {
      //       order: "asc",
      //       caseInsensitive: true,
      //     },
      //   },
      // ],

      // Outras regras úteis
      "no-console": ["error", { allow: ["error", "info"] }], // Permitir apenas console.log e console.info
      "@typescript-eslint/no-unused-vars": "off", // Desabilitar em favor do unused-imports
      "@typescript-eslint/explicit-module-boundary-types": "off",
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },
  {
    ignores: [
      "node_modules/**",
      "dist/**",
      "build/**",
      "src/generated/**", // Ignorar arquivos gerados pelo sdkgen
      "*.config.js",
      "scripts/**",
    ],
  }
);