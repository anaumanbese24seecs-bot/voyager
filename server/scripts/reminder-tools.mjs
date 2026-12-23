import mongoose from 'mongoose';
import 'dotenv/config';

const uri = process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/voyager';
await mongoose.connect(uri);
const db = mongoose.connection;
const mode = process.argv[2];

if (mode === 'clear') {
  await db.collection('notifications').deleteMany({});
  await db.collection('departureestimates').deleteMany({});
  console.log('Cleared notifications and departure estimates.');
} else if (mode === 'due') {
  const r = await db.collection('notifications').updateOne(
    { type: 'itinerary_reminder' },
    { $set: { scheduledFor: new Date(Date.now() - 60000) } }
  );
  console.log('Made', r.modifiedCount, 'reminder due now.');
} else {
  console.log('Use: node scripts/reminder-tools.mjs clear   or   due');
}
await mongoose.disconnect();