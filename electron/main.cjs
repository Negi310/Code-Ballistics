const { app, BrowserWindow, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const { pathToFileURL } = require('node:url');

const isDev = Boolean(process.env.VITE_DEV_SERVER_URL);
const configuredServerUrl = process.env.CODE_BALLISTICS_SERVER_URL?.trim().replace(/\/+$/, '') || null;
let backend;
let logFilePath;
let backendUrl = configuredServerUrl || 'http://127.0.0.1:3001';
let backendClosing = false;

function log(message, error) {
  const line = `[${new Date().toISOString()}] ${message}${error ? `\n${error.stack || error}` : ''}\n`;

  try {
    if (!logFilePath) {
      const baseDir = app.isReady() ? app.getPath('userData') : path.join(app.getPath('appData'), 'code-ballistics');
      fs.mkdirSync(baseDir, { recursive: true });
      logFilePath = path.join(baseDir, 'main.log');
    }
    fs.appendFileSync(logFilePath, line);
  } catch {
    // Logging must never block startup.
  }
}

async function startBackend() {
  if (configuredServerUrl) {
    const parsedUrl = new URL(configuredServerUrl);
    if (!['http:', 'https:'].includes(parsedUrl.protocol) || parsedUrl.username || parsedUrl.password) {
      throw new Error('CODE_BALLISTICS_SERVER_URL must be an HTTP(S) URL without embedded credentials');
    }
    log(`Using configured backend ${backendUrl}`);
    return;
  }

  const preferredPort = Number(process.env.PORT || '3001');
  const serverPath = path.join(app.getAppPath(), 'server', 'index.js');
  log(`Starting backend from ${serverPath}`);
  const serverModule = await import(pathToFileURL(serverPath).href);

  try {
    backend = await serverModule.startServer(preferredPort, '127.0.0.1');
  } catch (error) {
    if (error && error.code === 'EADDRINUSE') {
      log(`Preferred port ${preferredPort} is busy, retrying with a random port`);
      backend = await serverModule.startServer(0, '127.0.0.1');
    } else {
      throw error;
    }
  }

  const address = backend.address();
  const port = typeof address === 'object' && address ? address.port : preferredPort;
  backendUrl = `http://127.0.0.1:${port}`;
  log(`Backend started at ${backendUrl}`);
}

async function createWindow() {
  log('Creating browser window');
  const window = new BrowserWindow({
    width: 1280,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#07080c',
    title: 'CODE Ballistics',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      additionalArguments: [`--code-ballistics-server-url=${backendUrl}`],
    },
  });

  window.removeMenu();
  window.once('ready-to-show', () => {
    log('Window ready to show');
    window.show();
  });
  window.webContents.on('did-fail-load', (_event, code, description, validatedURL) => {
    log(`Renderer failed to load: ${code} ${description} ${validatedURL}`);
  });
  window.webContents.on('render-process-gone', (_event, details) => {
    log(`Renderer process gone: ${details.reason}`);
  });
  window.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: 'deny' };
  });

  if (isDev) {
    log(`Loading dev URL ${process.env.VITE_DEV_SERVER_URL}`);
    await window.loadURL(process.env.VITE_DEV_SERVER_URL);
    window.webContents.openDevTools({ mode: 'detach' });
    return;
  }

  if (configuredServerUrl) {
    log(`Loading remote application ${configuredServerUrl}`);
    await window.loadURL(configuredServerUrl);
    return;
  }

  const indexPath = path.join(app.getAppPath(), 'dist', 'index.html');
  log(`Loading packaged file ${indexPath}`);
  await window.loadFile(indexPath);
}

app.whenReady().then(async () => {
  log('App ready');
  await startBackend();
  await createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) {
      log('App activated with no windows, recreating window');
      createWindow();
    }
  });
}).catch((error) => {
  log('Fatal startup error', error);
  app.quit();
});

app.on('window-all-closed', () => {
  log('All windows closed');
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('before-quit', (event) => {
  log('Before quit');
  if (!backend || backendClosing) return;
  backendClosing = true;
  if (backend.fastify) {
    event.preventDefault();
    backend.fastify.close()
      .catch((error) => log('Backend shutdown failed', error))
      .finally(() => app.quit());
    return;
  }
  backend.close();
});

process.on('uncaughtException', (error) => {
  log('Uncaught exception', error);
  app.quit();
});

process.on('unhandledRejection', (error) => {
  log('Unhandled rejection', error);
  app.quit();
});
