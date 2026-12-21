import nextVitals from 'eslint-config-next/core-web-vitals'
import nextTs from 'eslint-config-next/typescript'
import { defineConfig, globalIgnores } from 'eslint/config'

const restrictImports = (files, groups, message) => ({
    files,
    rules: {
        'no-restricted-imports': ['error', { patterns: [{ group: groups, message }] }],
    },
})

const eslintConfig = defineConfig([
    ...nextVitals,
    ...nextTs,
    restrictImports(
        ['client/**'],
        ['@/mock-server/*'],
        'The UI talks to the API over HTTP only; the mock API is started in app/.',
    ),
    restrictImports(['mock-server/**'], ['@/client/*'], 'The mock API must not depend on the UI.'),
    restrictImports(['shared/**'], ['@/client/*', '@/mock-server/*'], 'Shared code depends on nothing else.'),
    globalIgnores(['.next/**', 'out/**', 'build/**', 'next-env.d.ts', 'public/mockServiceWorker.js']),
])

export default eslintConfig
