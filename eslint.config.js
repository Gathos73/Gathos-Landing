import { defineConfig, globalIgnores } from 'eslint/config'
import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTypeScript from 'eslint-config-next/typescript'
import globals from 'globals'
export default defineConfig([
  ...nextVitals,
  ...nextTypeScript,
  globalIgnores(['.next/**', 'dist/**', 'dist-ssr/**', 'next-env.d.ts']),
  { languageOptions: { globals: { ...globals.browser, ...globals.node, ...globals.worker } } },
  { files: ['**/*.{js,jsx,mjs}'], rules: {
    '@typescript-eslint/no-require-imports': 'off', '@typescript-eslint/no-unused-vars': 'off', '@typescript-eslint/no-explicit-any': 'off',
    'react-hooks/set-state-in-effect': 'off', 'react-hooks/static-components': 'off',
    'react-hooks/purity': 'off', 'react-hooks/immutability': 'off', 'react-hooks/exhaustive-deps': 'off',
    'react/display-name': 'off', 'react/no-unescaped-entities': 'off', '@next/next/no-img-element': 'off',
    '@next/next/no-html-link-for-pages': 'off', 'no-empty': 'off',
  } },
])
