// Adds the administrator accounts listed in server/admin-accounts.local.json (ignored by Git).
// It only adds missing accounts: existing users, their roles and their passwords are never changed.
// Dry run by default. To write: npm run seed:admins -- --confirm=<database name>
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import User from '../models/User.js';
import { writeConfirmed } from '../utils/scriptTarget.js';

const file = process.env.ADMIN_ACCOUNTS_FILE || fileURLToPath(new URL('../../admin-accounts.local.json', import.meta.url));

const strong = (value) =>
  typeof value === 'string' && value.length >= 10 && Buffer.byteLength(value) <= 72 &&
  /[a-z]/.test(value) && /[A-Z]/.test(value) && /[0-9]/.test(value);

try {
  const accounts = JSON.parse(readFileSync(file, 'utf8'));
  for (const { email, password } of accounts) {
    if (!strong(password)) throw new Error(`The password for ${email} needs 10-72 characters with upper case, lower case and a number.`);
  }

  await connectDB(env.mongoUri);
  const confirmed = writeConfirmed();
  for (const { name, email, password } of accounts) {
    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      console.log(`Exists, left unchanged: ${email} (role: ${existing.role})`);
    } else if (confirmed) {
      const admin = new User({ name, email, role: 'admin', emailVerified: true });
      // These addresses have no inbox unless changed, so do not queue email to them.
      admin.travelPreferences.alertChannels.email = false;
      await admin.setPassword(password);
      await admin.save();
      console.log(`Added administrator: ${email}`);
    } else {
      console.log(`Would add administrator: ${email}`);
    }
  }
  if (!confirmed) console.log('Dry run: nothing was changed.');
} catch (error) {
  console.error('Failed:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
