/**
 * Create or reset the admin account.
 * Usage:
 *   npm run create-admin
 *   ADMIN_USERNAME=admin ADMIN_PASSWORD='a-strong-password' npm run create-admin
 */
const fs = require('fs');
const path = require('path');
const readline = require('readline');
const bcrypt = require('bcryptjs');

const ADMIN_FILE = path.join(__dirname, '..', 'data', 'admin.json');

async function save(username, password) {
  if (!username || username.length < 3) throw new Error('Username must be at least 3 characters.');
  if (!password || password.length < 10) throw new Error('Password must be at least 10 characters.');
  const passwordHash = await bcrypt.hash(password, 12);
  fs.mkdirSync(path.dirname(ADMIN_FILE), { recursive: true });
  fs.writeFileSync(ADMIN_FILE, JSON.stringify({ username, passwordHash, createdAt: new Date().toISOString() }, null, 2));
  console.log(`\nAdmin account created for username "${username}".`);
  console.log('Keep your password safe — it is stored only as a secure hash.\n');
}

(async () => {
  const envUser = process.env.ADMIN_USERNAME;
  const envPass = process.env.ADMIN_PASSWORD;
  if (envUser && envPass) {
    try { await save(envUser, envPass); } catch (e) { console.error('Error:', e.message); process.exit(1); }
    return;
  }
  const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
  const ask = (q) => new Promise((r) => rl.question(q, r));
  try {
    const username = (await ask('Admin username: ')).trim();
    const password = (await ask('Admin password (min 10 characters): ')).trim();
    const confirm = (await ask('Confirm password: ')).trim();
    if (password !== confirm) throw new Error('Passwords do not match.');
    await save(username, password);
  } catch (e) {
    console.error('Error:', e.message);
    process.exit(1);
  } finally {
    rl.close();
  }
})();
