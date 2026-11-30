import { mkdir, copyFile } from 'node:fs/promises';

await mkdir('www', { recursive: true });

const files = [
  'index.html',
  'style.css',
  'main.js',
  'robloxStudio.js',
  'deskAI.js',
  'coinFactory.js',
  'trading.js',
  'messages.js',
  'myComputer.js',
  'letter.js'
];

for (const file of files) {
  await copyFile(file, `www/${file}`);
}

console.log('WinDesk web files prepared.');
