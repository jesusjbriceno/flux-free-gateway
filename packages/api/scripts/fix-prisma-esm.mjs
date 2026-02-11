/**
 * fix-prisma-esm.mjs
 * --------------------------------------------------
 * Post-build script que añade extensiones .js a los
 * imports relativos generados por Prisma en dist/.
 * Necesario porque Prisma 7 (prisma-client) genera
 * .ts con imports sin extensión y tsc los mantiene.
 * --------------------------------------------------
 */
import { readdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

const TARGET_DIR = 'dist/generated';

function fixFile(filePath) {
  let content = readFileSync(filePath, 'utf8');
  const original = content;

  // Añadir .js a imports/exports relativos sin extensión
  // Matches: from "./foo"  |  from '../bar'  |  export * from "./baz"
  content = content.replace(
    /(from\s+['"])(\.\.?\/[^'"]+?)(?<!\.js|\.json|\.mjs|\.cjs)(['"])/g,
    '$1$2.js$3',
  );

  if (content !== original) {
    writeFileSync(filePath, content);
    console.log(`  ✔ Fixed: ${filePath}`);
  }
}

function walkDir(dir) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) {
      walkDir(full);
    } else if (entry.name.endsWith('.js')) {
      fixFile(full);
    }
  }
}

try {
  statSync(TARGET_DIR);
} catch {
  console.log('⚠ No dist/generated directory found — skipping ESM fix.');
  process.exit(0);
}

console.log('🔧 Fixing Prisma ESM imports in dist/generated/...');
walkDir(TARGET_DIR);
console.log('✅ Done.');
