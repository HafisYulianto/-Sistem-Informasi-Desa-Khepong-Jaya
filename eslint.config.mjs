import { FlatCompat } from '@eslint/eslintrc';
import { fileURLToPath } from 'node:url';

const compat = new FlatCompat({
  baseDirectory: fileURLToPath(new URL('.', import.meta.url)),
});

const config = [
  {
    ignores: [
      '.next/**',
      '.serena/**',
      'build/**',
      'coverage/**',
      'out/**',
      'next-env.d.ts',
      'public/maplibre-gl-csp-worker.js',
    ],
  },
  ...compat.extends('next/core-web-vitals'),
];

export default config;
