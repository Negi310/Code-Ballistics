const { spawn } = require('node:child_process');
const electronPath = require('electron');

const devServerUrl = process.env.VITE_DEV_SERVER_URL || 'http://127.0.0.1:5173';
const timeoutMs = 60_000;
const intervalMs = 500;
const startedAt = Date.now();

async function waitForDevServer() {
  while (Date.now() - startedAt < timeoutMs) {
    try {
      const response = await fetch(devServerUrl);
      if (response.ok) {
        return;
      }
    } catch {
      // Vite is still starting.
    }

    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }

  throw new Error(`Timed out waiting for ${devServerUrl}`);
}

waitForDevServer()
  .then(() => {
    const child = spawn(electronPath, ['.'], {
      stdio: 'inherit',
      env: {
        ...process.env,
        VITE_DEV_SERVER_URL: devServerUrl,
      },
    });

    child.on('exit', (code) => {
      process.exit(code ?? 0);
    });
  })
  .catch((error) => {
    console.error(error);
    process.exit(1);
  });
