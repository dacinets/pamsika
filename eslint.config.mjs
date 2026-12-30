import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
    // Node scripts that film the guide videos (CommonJS, run by hand).
    "tools/guides/**",
    "tools/teaser-v3/**",
    "tools/teaser/**",
  ]),
  {
    // The site is a static export with no server components at request time:
    // client effects legitimately read browser-only state (location, hash) and
    // start data loads that set a loading flag. Keep the signal, not the block.
    rules: {
      "react-hooks/set-state-in-effect": "warn",
      // Native <a> navigation is deliberate (see components/site/SiteLink.tsx).
      "@next/next/no-html-link-for-pages": "off",
    },
  },
  {
    files: ["components/ui/**/*.{ts,tsx}", "hooks/use-mobile.ts"],
    rules: {
      // These files are vendored verbatim from shadcn@4.17.0. Keep the
      // registry source intact while applying the stricter rules to Site code.
      "@typescript-eslint/no-unused-vars": "off",
      "react-hooks/purity": "off",
      "react-hooks/set-state-in-effect": "off",
    },
  },
]);

export default eslintConfig;
