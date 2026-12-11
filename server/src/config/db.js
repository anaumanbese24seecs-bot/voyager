import mongoose from 'mongoose';

// Fail fast when MongoDB is unreachable instead of waiting for the 30s driver default.
const SERVER_SELECTION_TIMEOUT_MS = 10000;

let listenersAttached = false;
let closingIntentionally = false;
let hasConnected = false;

// Hide any username/password before a connection string is logged.
export const redactUri = (uri) => String(uri).replace(/\/\/[^@/]+@/, '//***:***@');

const attachConnectionListeners = () => {
  if (listenersAttached) return;
  listenersAttached = true;
  const { connection } = mongoose;
  /* eslint-disable no-console */
  connection.on('error', (error) => {
    console.error(`MongoDB connection error: ${error.message}`);
  });
  connection.on('disconnected', () => {
    if (hasConnected && !closingIntentionally) console.warn('MongoDB disconnected. The driver will keep trying to reconnect.');
  });
  connection.on('reconnected', () => {
    console.log('MongoDB reconnected.');
  });
  /* eslint-enable no-console */
};

export const connectDB = async (uri) => {
  if (!uri || typeof uri !== 'string') {
    throw new Error('MongoDB connection string is missing. Set MONGODB_URI in server/.env (see server/.env.example).');
  }
  mongoose.set('strictQuery', true);
  attachConnectionListeners();
  closingIntentionally = false;

  let conn;
  try {
    conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: SERVER_SELECTION_TIMEOUT_MS });
  } catch (error) {
    throw new Error(
      `Could not connect to MongoDB at ${redactUri(uri)} within ${SERVER_SELECTION_TIMEOUT_MS / 1000}s. ` +
        `Check that MongoDB is running and MONGODB_URI is correct. (${error.message})`,
      { cause: error }
    );
  }
  hasConnected = true;
  if (process.env.NODE_ENV !== 'test') {
    // eslint-disable-next-line no-console
    console.log(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);
  }
  return conn;
};

export const disconnectDB = async () => {
  closingIntentionally = true;
  await mongoose.disconnect();
};
