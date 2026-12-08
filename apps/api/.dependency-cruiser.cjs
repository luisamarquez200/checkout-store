/** Architecture rules that ESLint cannot express: cycles and module public APIs. */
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
      name: 'module-public-api',
      severity: 'error',
      comment:
        'A module is used through its index.ts (and its Nest module); adapters may share ' +
        'infrastructure mappers and DTOs.',
      from: { path: '^src/modules/([^/]+)/' },
      to: {
        path: '^src/modules/[^/]+/',
        pathNot: [
          '^src/modules/$1/',
          '^src/modules/[^/]+/index\\.ts$',
          '^src/modules/[^/]+/[^/]+\\.module\\.ts$',
          '^src/modules/[^/]+/infrastructure/.+\\.(mapper|dto)\\.ts$',
        ],
      },
    },
    {
      name: 'shared-is-independent',
      severity: 'error',
      comment: 'shared/ is used by modules and never depends on them.',
      from: { path: '^src/shared/' },
      to: { path: '^src/(modules|app)/' },
    },
    {
      name: 'not-to-test',
      severity: 'error',
      comment: 'Production code never imports test helpers.',
      from: { path: '^src/', pathNot: '\\.(spec|e2e-spec)\\.ts$' },
      to: { path: '^test/' },
    },
  ],
  options: {
    doNotFollow: { path: 'node_modules' },
    exclude: { path: '(^|/)(dist|coverage)/' },
    tsPreCompilationDeps: true,
    tsConfig: { fileName: 'tsconfig.json' },
    enhancedResolveOptions: { extensions: ['.ts', '.js'] },
  },
};
