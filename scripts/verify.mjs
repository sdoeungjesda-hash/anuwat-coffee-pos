import fs from 'node:fs';
import path from 'node:path';
import { execSync } from 'node:child_process';

const ROOT = process.cwd();
let failures = 0;

function pass(msg) {
  console.log(`✅ ${msg}`);
}
function fail(msg) {
  console.error(`❌ ${msg}`);
  failures += 1;
}

console.log('--- Coffee+ Automated Verification (npm run verify) ---');

// 1. Check no Tailwind CDN in index.html
const indexHtml = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
if (/cdn\.tailwindcss\.com/i.test(indexHtml)) {
  fail('index.html must NOT use runtime Tailwind CDN!');
} else {
  pass('index.html uses compiled Tailwind CSS (no CDN)');
}

// 2. Check server/index.js syntax
try {
  execSync('node --check server/index.js', { stdio: 'pipe' });
  pass('server/index.js syntax OK');
} catch (err) {
  fail(`server/index.js syntax error: ${err.message}`);
}

// 3. Run production build (Vite + esbuild minify + compiled Tailwind)
try {
  execSync('npm run build', { stdio: 'pipe' });
  pass('Production build (Vite + Tailwind + esbuild) succeeded');
} catch (err) {
  fail(`Production build failed: ${err.stderr?.toString() || err.message}`);
}

// 4. Verify dist artifacts
const distDir = path.join(ROOT, 'dist');
const requiredFiles = ['index.html', 'manifest.json', 'version.json'];
for (const f of requiredFiles) {
  if (fs.existsSync(path.join(distDir, f))) pass(`dist/${f} exists`);
  else fail(`dist/${f} missing`);
}

const assetsDir = path.join(distDir, 'assets');
const assetFiles = fs.existsSync(assetsDir) ? fs.readdirSync(assetsDir) : [];
const hasCss = assetFiles.some((f) => f.endsWith('.css'));
const hasJs = assetFiles.some((f) => f.endsWith('.js'));
if (hasCss && hasJs) pass(`Compiled CSS & minified JS bundle found (${assetFiles.join(', ')})`);
else fail('Missing compiled CSS or JS bundle in dist/assets');

// 5. Verify version.json is valid JSON
try {
  const v = JSON.parse(fs.readFileSync(path.join(distDir, 'version.json'), 'utf8'));
  if (v.version) pass(`dist/version.json valid (${v.version})`);
  else fail('dist/version.json missing version field');
} catch (err) {
  fail(`dist/version.json invalid: ${err.message}`);
}

if (failures > 0) {
  console.error(`\nVerification FAILED with ${failures} error(s).`);
  process.exit(1);
}
console.log('\n🎉 All Coffee+ verification checks passed (0 errors)!');
