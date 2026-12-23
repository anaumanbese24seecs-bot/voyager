import mongoose from 'mongoose';
import { redactUri } from '../config/db.js';
import { env } from '../config/env.js';

// Scripts that write data only report by default. Writing needs --confirm=<database name>,
// so nobody can change the wrong database by accident.
export const writeConfirmed = () => {
  const database = mongoose.connection.name;
  console.log(`Database: ${redactUri(env.mongoUri).split('?')[0]} (name: ${database})`);
  const given = process.argv.find((arg) => arg.startsWith('--confirm='))?.slice('--confirm='.length);
  if (given === undefined) return false;
  if (given !== database) {
    throw new Error(`--confirm must be the database name "${database}". Nothing was changed.`);
  }
  return true;
};
