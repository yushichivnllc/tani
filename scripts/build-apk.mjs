/**
 * Build the static Next.js export used by the Capacitor Android shell.
 *
 * Next.js `output: 'export'` cannot include dynamic app/api route handlers.
 * Move that directory aside for the duration of the build and always restore it.
 * The same entrypoint works locally and in GitHub Actions, so callers do not
 * need to duplicate shell-specific move/trap logic.
 */
import { existsSync, mkdirSync, renameSync } from 'node:fs';
import { spawnSync } from 'node:child_process';
import { dirname, join } from 'node:path';

const root = process.cwd();
const apiDir = join(root, 'app', 'api');
const backupDir = join(root, '.apk-build');
const backupApi = join(backupDir, 'api');
let movedApi = false;

function restoreApi() {
  if (!movedApi) return;
  if (existsSync(backupApi) && !existsSync(apiDir)) {
    mkdirSync(dirname(apiDir), { recursive: true });
    renameSync(backupApi, apiDir);
  }
  movedApi = false;
}

process.on('exit', restoreApi);
process.on('SIGINT', () => {
  restoreApi();
  process.exit(130);
});
process.on('SIGTERM', () => {
  restoreApi();
  process.exit(143);
});

try {
  if (existsSync(apiDir)) {
    if (existsSync(backupApi)) {
      throw new Error(`${backupApi} already exists; refusing to overwrite it`);
    }
    mkdirSync(backupDir, { recursive: true });
    renameSync(apiDir, backupApi);
    movedApi = true;
  }

  const nextBin = join(root, 'node_modules', 'next', 'dist', 'bin', 'next');
  const result = spawnSync(process.execPath, [nextBin, 'build'], {
    cwd: root,
    env: { ...process.env, TANI_BUILD_TARGET: 'apk' },
    stdio: 'inherit',
  });
  if (result.error) throw result.error;
  process.exitCode = result.status ?? 1;
} finally {
  restoreApi();
}
