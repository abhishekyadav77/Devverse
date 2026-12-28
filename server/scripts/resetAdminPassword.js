import { createInterface } from 'node:readline/promises';
import { Writable } from 'node:stream';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { passwordField } from '../validators/auth.validator.js';
import { replacePassword } from '../controllers/auth.controller.js';

async function reset() {
  const email = process.argv[2]?.trim().toLowerCase();
  if (!email || process.argv.length !== 3 || !process.stdin.isTTY || !process.stdout.isTTY) {
    console.error('Run node scripts/resetAdminPassword.js <admin-email> in an interactive terminal.');
    process.exitCode = 1;
    return;
  }
  await mongoose.connect(env.mongoUri, { autoIndex: false, autoCreate: false, serverSelectionTimeoutMS: 12000 });
  const account = { email, role: 'admin', status: 'active' };
  const user = await User.findOne(account).select('+password');
  if (!user) throw new Error();

  // Discard readline's echo and keep credentials out of arguments and shell history.
  const output = new Writable({ write(_chunk, _encoding, done) { done(); } });
  const rl = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  const ask = async label => {
    process.stdout.write(label);
    const answer = await rl.question('');
    console.log();
    return answer;
  };
  try {
    console.log('Reset DevVerse admin password for %s. Input is hidden. Ctrl+C cancels.', email);
    while (true) {
      const password = await ask('New password: ');
      const result = passwordField.safeParse(password);
      if (!result.success) {
        console.log(result.error.issues[0].message);
        continue;
      }
      if (await user.comparePassword(password)) {
        console.log('Choose a different password.');
        continue;
      }
      if (password !== await ask('Confirm new password: ')) {
        console.log('Passwords did not match. Try again.');
        continue;
      }
      rl.close();
      await replacePassword({ ...account, _id: user._id, password: user.password }, password);
      console.log('Password updated. Sign in again at /login and open /admin.');
      return;
    }
  } finally {
    rl.close();
  }
}

try {
  await reset();
} catch {
  console.error('Could not confirm the reset. Check the database connection and active admin account.');
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
