// Marks accounts created before email verification existed as verified.
// Dry run by default. To write: npm run users:verify-existing -- --confirm=<database name>
import { connectDB, disconnectDB } from '../src/config/db.js';
import { env } from '../src/config/env.js';
import User from '../src/models/User.js';
import { writeConfirmed } from '../src/utils/scriptTarget.js';

try {
  await connectDB(env.mongoUri);
  const filter = { emailVerified: { $exists: false } };
  const count = await User.countDocuments(filter);
  if (writeConfirmed()) {
    const result = await User.updateMany(filter, { $set: { emailVerified: true } });
    console.log(`Marked ${result.modifiedCount} existing account(s) as verified. Passwords were not touched.`);
  } else {
    console.log(`Dry run: ${count} existing account(s) would be marked as verified. Nothing was changed.`);
  }
} catch (error) {
  console.error('Failed:', error.message);
  process.exitCode = 1;
} finally {
  await disconnectDB();
}
