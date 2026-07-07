const { contextBridge } = require('electron');

const serverUrlArg = process.argv.find((arg) => arg.startsWith('--code-ballistics-server-url='));
const serverUrl = serverUrlArg ? serverUrlArg.slice('--code-ballistics-server-url='.length) : null;

contextBridge.exposeInMainWorld('codeBallisticsDesktop', {
  platform: process.platform,
  serverUrl,
});
