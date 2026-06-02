const { networkInterfaces } = require('os');
const { spawn } = require('child_process');

const DEFAULT_WEB_APP_PORT = '3000';

function getLanAddress() {
  const interfaces = networkInterfaces();

  for (const entries of Object.values(interfaces)) {
    for (const entry of entries || []) {
      if (entry.family === 'IPv4' && !entry.internal && !entry.address.startsWith('169.254.')) {
        return entry.address;
      }
    }
  }

  return 'localhost';
}

function shouldAutoResolve(value) {
  if (!value) {
    return true;
  }

  const normalizedValue = value.trim().toLowerCase();

  return normalizedValue === 'auto' || normalizedValue.includes('localhost');
}

const webAppPort =
  process.env.EXPO_PUBLIC_WEB_APP_PORT ||
  process.env.WEB_APP_PORT ||
  DEFAULT_WEB_APP_PORT;
const currentWebAppUrl = process.env.EXPO_PUBLIC_WEB_APP_URL;
const webAppUrl = shouldAutoResolve(currentWebAppUrl)
  ? `http://${getLanAddress()}:${webAppPort}`
  : currentWebAppUrl;
const expoArgs = process.argv.slice(2);

process.env.EXPO_PUBLIC_WEB_APP_URL = webAppUrl;

console.log(`WebView URL: ${webAppUrl}`);

const child = spawn('npx', ['expo', ...expoArgs], {
  env: process.env,
  shell: process.platform === 'win32',
  stdio: 'inherit',
});

child.on('exit', (code) => {
  process.exit(code ?? 0);
});
