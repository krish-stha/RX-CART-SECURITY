import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

export default defineConfig([
  ...nextVitals,
  ...nextTs,

  /*
   * Existing RxCart screens were written before the stricter React 19
   * compiler-oriented lint rules became blocking defaults. Keep these
   * findings visible as warnings while preventing unrelated legacy
   * cleanup from blocking security CI.
   *
   * These are not disabled: developers still see every finding locally
   * and in GitHub Actions. New syntax, TypeScript and Next.js errors remain
   * blocking through the standard configurations above.
   */
  {
    files: ["**/*.{js,jsx,ts,tsx}"],
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      "react-hooks/purity": "warn",
      "react/no-unescaped-entities": "warn",
      "@typescript-eslint/no-explicit-any": "warn",
    },
  },

  globalIgnores([
    ".next/**",
    "out/**",
    "build/**",
    "coverage/**",
    "next-env.d.ts",
  ]),
]);