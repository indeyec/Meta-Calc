import eslint from "@eslint/js";
import tseslint from "typescript-eslint";

export default tseslint.config(
  eslint.configs.recommended,
  ...tseslint.configs.recommended,
  {
    ignores: ["dist/", "node_modules/"],
  },
  {
    files: ["src/core/stem/snowball-russian.ts"],
    rules: {
      "@typescript-eslint/ban-ts-comment": "off",
    },
  },
);
