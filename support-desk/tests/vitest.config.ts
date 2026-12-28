import path from 'node:path';
import { defineConfig } from 'vitest/config';

const root = path.resolve(import.meta.dirname, '..');

// Pages and components import through `@/`, as in tsconfig.json.
export default defineConfig({ root, resolve: { alias: { '@': root } } });
