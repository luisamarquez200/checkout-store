import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import prettier from 'eslint-config-prettier';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';

const PARENT_IMPORT = {
  regex: '^\\.\\./',
  message: 'Use a path alias (@shared, @modules, @config, @app, @test, @/) instead of ../',
};

const FRAMEWORK_AND_IO = [
  '@nestjs/*',
  '@aws-sdk/*',
  'zod',
  'class-validator',
  'class-transformer',
  '@config/*',
  '@app/*',
  '@shared/infrastructure/*',
  '@modules/*/infrastructure/*',
];

/** `no-restricted-imports` replaces its options per override, so every layer repeats the base. */
const restrictImports = (forbidden = [], message = '', paths = []) => [
  'error',
  {
    paths,
    patterns: [PARENT_IMPORT, ...(forbidden.length > 0 ? [{ group: forbidden, message }] : [])],
  },
];

const WEB_UNTYPED_HOOKS = [
  {
    name: 'react-redux',
    importNames: ['useDispatch', 'useSelector'],
    message: 'Use the typed useAppDispatch / useAppSelector from @/app/hooks',
  },
];

const restrictWebImports = (forbidden = [], message = '') =>
  restrictImports(forbidden, message, WEB_UNTYPED_HOOKS);

const WEB_STATE_AND_IO = [
  'react-redux',
  '@reduxjs/toolkit',
  '@/app/*',
  '@/features/*/api/*',
  '@/features/*/store/*',
  '@/shared/lib/http-client',
  '@/shared/lib/safe-storage',
];

const API_DOMAIN = [
  'apps/api/src/modules/*/domain/**/*.ts',
  'apps/api/src/shared/domain/**/*.ts',
  'apps/api/src/shared/ports/**/*.ts',
  'apps/api/src/shared/result.ts',
  'apps/api/src/shared/domain-error.ts',
  'apps/api/src/shared/validation.ts',
];

export default tseslint.config(
  {
    ignores: ['**/node_modules/**', '**/dist/**', '**/coverage/**', '**/cdk.out/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.strictTypeChecked,
  {
    languageOptions: {
      globals: { ...globals.node },
      parserOptions: {
        projectService: { allowDefaultProject: ['*.mjs'] },
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-explicit-any': 'error',
      '@typescript-eslint/no-unsafe-assignment': 'error',
      '@typescript-eslint/no-unsafe-member-access': 'error',
      '@typescript-eslint/no-unsafe-call': 'error',
      '@typescript-eslint/no-unsafe-return': 'error',
      '@typescript-eslint/no-unsafe-argument': 'error',
      '@typescript-eslint/ban-ts-comment': 'error',
      '@typescript-eslint/consistent-type-assertions': ['error', { assertionStyle: 'never' }],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_', varsIgnorePattern: '^_' },
      ],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'no-console': 'error',
      'no-restricted-imports': restrictImports(),
    },
  },
  {
    files: API_DOMAIN,
    rules: {
      'no-restricted-imports': restrictImports(
        [...FRAMEWORK_AND_IO, '@modules/*/application/*'],
        'The domain is pure TypeScript: no framework, I/O, application or infrastructure code',
      ),
    },
  },
  {
    files: ['apps/api/src/modules/*/application/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictImports(
        FRAMEWORK_AND_IO,
        'Use cases depend only on domain ports: no framework, I/O or infrastructure code',
      ),
    },
  },
  {
    files: ['**/*.spec.ts', '**/*.spec.tsx', '**/*.e2e-spec.ts', 'apps/*/test/**/*.{ts,tsx}'],
    rules: {
      '@typescript-eslint/unbound-method': 'off',
    },
  },
  {
    files: ['**/*.{js,mjs,cjs}'],
    extends: [tseslint.configs.disableTypeChecked],
  },
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat['recommended-latest'], reactRefresh.configs.vite],
    languageOptions: {
      globals: { ...globals.browser },
    },
    rules: {
      'no-restricted-imports': restrictWebImports(),
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'Use the http client in @/shared/lib or a feature api/' },
        { name: 'localStorage', message: 'Use @/shared/lib/safe-storage' },
        { name: 'sessionStorage', message: 'Use @/shared/lib/safe-storage' },
      ],
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.type='MetaProperty'][property.name='env']",
          message: 'Read configuration from @/shared/config/env',
        },
      ],
    },
  },
  {
    files: ['apps/web/src/shared/lib/**/*.ts', 'apps/web/test/**/*.{ts,tsx}', '**/*.spec.{ts,tsx}'],
    rules: { 'no-restricted-globals': 'off' },
  },
  {
    files: ['apps/web/src/shared/config/env.ts'],
    rules: { 'no-restricted-syntax': 'off' },
  },
  {
    files: ['apps/web/src/app/hooks.ts'],
    rules: { 'no-restricted-imports': restrictImports() },
  },
  {
    files: ['apps/web/src/shared/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': restrictWebImports(
        [...WEB_STATE_AND_IO, '@/features/*'],
        'shared/ui is presentation only: props in, callbacks out',
      ),
    },
  },
  {
    files: ['apps/web/src/features/*/components/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': restrictWebImports(
        WEB_STATE_AND_IO,
        'Feature components receive data and callbacks by props; pages connect them',
      ),
    },
  },
  {
    files: ['apps/web/src/features/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictWebImports(
        [
          ...WEB_STATE_AND_IO,
          'react',
          'react-dom',
          '@/shared/ui/*',
          '@/features/*/components/*',
          '@/features/*/hooks/*',
          '@/features/*/pages/*',
        ],
        'The checkout domain is pure TypeScript: no React, Redux or I/O',
      ),
    },
  },
  {
    files: ['apps/web/src/features/*/store/**/*.ts'],
    rules: {
      'no-restricted-imports': restrictWebImports(
        ['react', 'react-dom', '@/shared/ui/*', '@/shared/lib/safe-storage', '@/app/*'],
        'Slices and thunks do not render nor touch storage; persistence lives in the app listener',
      ),
    },
  },
  prettier,
);
