/** Architecture rules that ESLint cannot express: cycles and feature public APIs. */
module.exports = {
  forbidden: [
    {
      name: 'no-circular',
      severity: 'error',
      comment: 'Circular dependencies hide coupling and break initialization order.',
      from: {},
      to: { circular: true },
    },
    {
      name: 'feature-public-api',
      severity: 'error',
      comment: 'A feature is used by others only through its index.ts.',
      from: { path: '^src/features/([^/]+)/' },
      to: {
        path: '^src/features/[^/]+/',
        pathNot: ['^src/features/$1/', '^src/features/[^/]+/index\\.ts$'],
      },
    },
    {
      name: 'shared-is-independent',
      severity: 'error',
      comment: 'shared/ is used by features and the app, never the other way round.',
      from: { path: '^src/shared/' },
      to: { path: '^src/(features|app)/' },
    },
    {
      name: 'features-do-not-use-app',
      severity: 'error',
      comment: 'The app composes features; features never import it (except typed hooks).',
      from: { path: '^src/features/' },
      to: { path: '^src/app/', pathNot: '^src/app/hooks\\.ts$' },
    },
    {
      name: 'not-to-test',
      severity: 'error',
      comment: 'Production code never imports test helpers.',
      from: { path: '^src/', pathNot: '\\.spec\\.tsx?$' },
      to: { path: '^test/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(dist|coverage)/' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.tsx', '.js'] },
  },
};
