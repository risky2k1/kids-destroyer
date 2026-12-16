import { defineConfig, globalIgnores } from 'eslint/config';
import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTs from 'eslint-config-next/typescript';
import prettier from 'eslint-config-prettier/flat';

// Layer boundaries — see .claude/skills/fe-react-structure/SKILL.md §2.
const noParentHops = { group: ['../../*'], message: 'Dùng alias @/ thay vì ../../' };
const restrict = (...patterns) => ({
  'no-restricted-imports': ['error', { patterns: [noParentHops, ...patterns] }],
});
const ban = (group, message) => ({ group, message });

const themeInternals = ban(['@/themes/*'], 'Chỉ import theme đang dùng: @/themes');

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  { files: ['src/**/*.{ts,tsx}'], rules: restrict() },
  {
    files: ['src/app/**/*.{ts,tsx}'],
    rules: restrict(themeInternals),
  },
  {
    // The parentheses of the route group are escaped: they are glob syntax.
    files: ['src/app/\\(site\\)/**/*.{ts,tsx}'],
    rules: restrict(
      themeInternals,
      ban(['@/app/admin/*', '@/plugins/*/admin'], 'Site công khai không import màn quản trị'),
    ),
  },
  {
    files: ['src/app/admin/**/*.{ts,tsx}'],
    rules: restrict(
      themeInternals,
      ban(['@/app/(site)/*'], 'Quản trị không import site công khai'),
    ),
  },
  {
    files: ['src/core/**/*.{ts,tsx}'],
    rules: restrict(
      ban(
        ['@/app/*', '@/packages/*', '@/plugins/*', '@/themes/*'],
        'core không được biết đến app/packages/plugins/themes',
      ),
    ),
  },
  {
    files: ['src/themes/**/*.{ts,tsx}'],
    rules: restrict(
      ban(['@/app/*', '@/packages/*'], 'theme chỉ nhận dữ liệu qua props'),
      ban(
        ['@/plugins/*/admin', '@/plugins/*/*/*'],
        'Theme import module trong plugin qua index: @/plugins/<plugin>/<module>',
      ),
    ),
  },
  {
    // Registry sidebar skeleton uses Math.random for bar width. Do not edit the generated file.
    files: ['src/core/kit/ui/sidebar.tsx'],
    rules: { 'react-hooks/purity': 'off' },
  },
  {
    files: ['src/packages/**/*.{ts,tsx}'],
    rules: restrict(
      ban(['@/app/*', '@/themes/*'], 'packages không import app/themes'),
      ban(
        ['@/packages/*/*', '!@/packages/*/server', '!@/packages/*/client'],
        'Import module qua public index: @/packages/<name>',
      ),
      ban(['@/plugins/*'], 'packages là hạ tầng dùng chung, không phụ thuộc plugin'),
    ),
  },
  {
    files: ['src/plugins/**/*.{ts,tsx}'],
    rules: restrict(
      ban(['@/app/*', '@/themes/*'], 'plugins không import app/themes'),
      ban(
        ['@/packages/*/*', '!@/packages/*/server', '!@/packages/*/client'],
        'Import module qua public index: @/packages/<name>',
      ),
      ban(
        ['@/plugins/*/*/*', '!@/plugins/*/*/server', '!@/plugins/*/*/client', '!@/plugins/*/*/map'],
        'Import module trong plugin qua index: @/plugins/<plugin>/<module>',
      ),
    ),
  },
  prettier,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    '.next/**',
    'out/**',
    'build/**',
    'next-env.d.ts',
    '.superpowers/**',
  ]),
]);

export default eslintConfig;
