// Starts the whole project with one command:
//   Level 1 game  -> http://localhost:3000
//   Admin panel   -> http://localhost:3001
//   Level 2 game  -> http://localhost:3002
//
// Run from the project root:  node start-all.js
// Requires `npm install` to have been run once inside the "level1" folder.

const path = require('path');
const fs = require('fs');
const { spawn } = require('child_process');

const root = __dirname;
const lvl1Dir = path.join(root, 'level1');
const lvl2Dir = path.join(root, 'level2');
const adminDir = path.join(root, 'admin');

if (!fs.existsSync(path.join(lvl1Dir, 'node_modules', 'express'))) {
  console.error('Missing dependencies. Run "npm install" inside the "level1" folder first.');
  process.exit(1);
}

const children = [];

function run(name, cwd, command, args, env = {}) {
  const child = spawn(command, args, {
    cwd,
    env: { ...process.env, ...env },
    stdio: 'inherit',
  });
  child.on('exit', (code) => console.log(`[${name}] stopped (code ${code})`));
  children.push(child);
}

// Level 1 (game + API)
run('level 1', lvl1Dir, process.execPath, ['server.js'], { PORT: '3000' });

// Admin panel
run('admin', adminDir, process.execPath, ['admin-server.js']);

// Level 2 (static front end only, served with Express borrowed from level 1)
const express = require(path.join(lvl1Dir, 'node_modules', 'express'));
const level2App = express();
level2App.use('/sound', express.static(path.join(root, 'sound')));
level2App.use('/shared', express.static(path.join(root, 'shared')));
level2App.use(express.static(lvl2Dir));
level2App.listen(3002, () => {
  console.log('[level 2] running at http://localhost:3002');
});

console.log('\nAll services started:');
console.log('  Level 1 : http://localhost:3000');
console.log('  Admin   : http://localhost:3001');
console.log('  Level 2 : http://localhost:3002');
console.log('Press Ctrl+C to stop everything.\n');

function stopAll() {
  for (const child of children) {
    if (!child.killed) child.kill();
  }
  process.exit(0);
}

process.on('SIGINT', stopAll);
process.on('SIGTERM', stopAll);
