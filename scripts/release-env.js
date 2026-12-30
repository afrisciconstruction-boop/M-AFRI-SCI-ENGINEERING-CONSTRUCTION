const fs = require('fs');
const path = require('path');

const RELEASE_ENV_FILES = ['.env.release', '.env.release.local'];

function parseEnvFile(content) {
  const parsed = {};
  for (const rawLine of String(content || '').split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const eqIndex = line.indexOf('=');
    if (eqIndex === -1) continue;
    const key = line.slice(0, eqIndex).trim();
    if (!key) continue;
    let value = line.slice(eqIndex + 1).trim();
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    parsed[key] = value;
  }
  return parsed;
}

function loadReleaseEnv(projectRoot) {
  const merged = {};
  for (const relPath of RELEASE_ENV_FILES) {
    const filePath = path.join(projectRoot, relPath);
    if (!fs.existsSync(filePath)) continue;
    Object.assign(merged, parseEnvFile(fs.readFileSync(filePath, 'utf8')));
  }
  return merged;
}

function withReleaseEnv(projectRoot, env = process.env) {
  return { ...loadReleaseEnv(projectRoot), ...env };
}

module.exports = {
  RELEASE_ENV_FILES,
  loadReleaseEnv,
  withReleaseEnv
};
