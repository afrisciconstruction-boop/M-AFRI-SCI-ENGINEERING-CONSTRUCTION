const fs = require('fs');
const path = require('path');
const { withReleaseEnv } = require('./release-env');

const root = process.cwd();
const outDir = path.join(root, 'mobile-web');
const packageJson = JSON.parse(fs.readFileSync(path.join(root, 'package.json'), 'utf8'));
const releaseEnv = withReleaseEnv(root);

const staticFilesToCopy = [
  'styles.css',
  'app.js',
  'it-control.js',
  'manifest.webmanifest',
  'sw.js'
];

const dirsToCopy = [
  'icons',
  'pics'
];

function parseBoolean(value) {
  return ['1', 'true', 'yes', 'on'].includes(String(value || '').trim().toLowerCase());
}

function normalizeApiRoot(value) {
  const trimmed = String(value || '').trim();
  if (!trimmed) return '';
  const withoutTrailingSlash = trimmed.replace(/\/$/, '');
  return withoutTrailingSlash.endsWith('/api') ? withoutTrailingSlash : `${withoutTrailingSlash}/api`;
}

function isPrivateHttpApiRoot(apiRoot) {
  return /^http:\/\/(10\.\d+\.\d+\.\d+|127\.0\.0\.1|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+)(:\d+)?\/api$/i.test(apiRoot);
}

function isIpv4HttpApiRoot(apiRoot) {
  return /^http:\/\/\d{1,3}(?:\.\d{1,3}){3}(?::\d+)?\/api$/i.test(apiRoot);
}

function getReleaseApiRoot() {
  const buildTarget = String(releaseEnv.APP_BUILD_TARGET || 'mobile').trim().toLowerCase();
  const apiRoot = normalizeApiRoot(
    buildTarget === 'web'
      ? releaseEnv.APP_API_ROOT || releaseEnv.MOBILE_API_ROOT
      : releaseEnv.MOBILE_API_ROOT || releaseEnv.APP_API_ROOT
  );
  if (buildTarget === 'web') {
    return apiRoot.startsWith('https://') ? apiRoot : 'https://cdynikgclmfwuqdjnqbu.supabase.co/functions/v1/backend/api';
  }
  if (apiRoot.startsWith('https://')) return apiRoot;
  if (isPrivateHttpApiRoot(apiRoot)) return apiRoot;
  if (isIpv4HttpApiRoot(apiRoot)) return apiRoot;
  return '';
}

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function cleanDir(dirPath) {
  if (fs.existsSync(dirPath)) {
    fs.rmSync(dirPath, { recursive: true, force: true });
  }
  ensureDir(dirPath);
}

function copyFileRel(relPath) {
  const src = path.join(root, relPath);
  const dest = path.join(outDir, relPath);
  if (!fs.existsSync(src)) {
    throw new Error(`Missing required file: ${relPath}`);
  }
  ensureDir(path.dirname(dest));
  fs.copyFileSync(src, dest);
}

function copyDirRel(relPath) {
  const src = path.join(root, relPath);
  const dest = path.join(outDir, relPath);
  if (!fs.existsSync(src)) return;
  fs.cpSync(src, dest, { recursive: true });
}

function listRootHtmlFiles() {
  return fs.readdirSync(root)
    .filter((entry) => entry.toLowerCase().endsWith('.html'))
    .sort();
}

function writeRuntimeConfig() {
  const apiPort = Number(releaseEnv.APP_API_PORT || releaseEnv.MOBILE_API_PORT || 4000);
  const apiRoot = getReleaseApiRoot();
  const config = {
    apiPort: Number.isFinite(apiPort) && apiPort > 0 ? apiPort : 4000,
    apiRoot,
    appVersion: releaseEnv.APP_VERSION_NAME || packageJson.version,
    buildTarget: releaseEnv.APP_BUILD_TARGET || 'mobile',
    builtAt: new Date().toISOString()
  };
  const output = `window.__APP_CONFIG__ = ${JSON.stringify(config, null, 2)};\n`;
  fs.writeFileSync(path.join(outDir, 'build-config.js'), output, 'utf8');
}

function run() {
  cleanDir(outDir);
  [...listRootHtmlFiles(), ...staticFilesToCopy].forEach(copyFileRel);
  if (parseBoolean(releaseEnv.INCLUDE_BUNDLED_UPLOADS)) {
    dirsToCopy.push('uploads');
  }
  dirsToCopy.forEach(copyDirRel);
  copyDirRel('configall');
  copyDirRel('siteledger');
  writeRuntimeConfig();
  console.log(`Staged web assets to ${path.relative(root, outDir)}`);
}

run();
