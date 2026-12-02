// @ts-check
import withNuxt from './.nuxt/eslint.config.mjs'
import prettier from 'eslint-config-prettier'

export default withNuxt(
  // Generated code is never linted or auto-fixed: app/components/ui is shadcn-vue CLI output (checked by
  // `pnpm check:ui`), shared/directus/schema.ts comes from `pnpm generate:types`.
  { ignores: ['app/components/ui/**', 'shared/directus/schema.ts', 'scripts/directus/**', 'docs/**'] },
  prettier,
  {
    rules: {
      'vue/multi-word-component-names': 'off',
      'vue/no-v-html': 'off',
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/no-unused-vars': ['warn', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }],
    },
  },
)
