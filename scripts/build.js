// Builds the static export and lays it out for Cloudflare Pages.
// Written in Node so it runs on Windows as well as Linux and macOS.
//
// Usage: node scripts/build.js [--production]
const { execSync } = require('child_process');
const fs = require('fs');

const env = { ...process.env };
if (process.argv.includes('--production')) env.NEXT_ENV = 'PRODUCTION';

try {
  execSync('next build', { stdio: 'inherit', env });
} catch (error) {
  process.exit(error.status || 1);
}

// start clean so pages removed from the app are not deployed again
fs.rmSync('dist', { recursive: true, force: true });
fs.cpSync('out', 'dist/development-tools', { recursive: true });
fs.copyFileSync('public/_headers', 'dist/_headers');
console.log('Copied the build to dist/');
