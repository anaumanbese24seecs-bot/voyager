import fs from 'node:fs';
import mongoose from 'mongoose';
import { connectDB, disconnectDB } from '../config/db.js';
import { env } from '../config/env.js';
import Destination from '../models/Destination.js';
import Resort from '../models/Resort.js';
import SpaService from '../models/SpaService.js';
import Activity from '../models/Activity.js';
import Place from '../models/Place.js';
import Guide from '../models/Guide.js';

// Adds the starter catalogue to an empty database. Unlike seed.js it never deletes or
// changes anything and creates no accounts, so it is safe to run in production.
const MODELS = [Destination, Resort, SpaService, Activity, Place, Guide];

const run = async () => {
  const catalogue = JSON.parse(fs.readFileSync(new URL('./catalogue.json', import.meta.url), 'utf8'));
  await connectDB(env.mongoUri);
  const counts = await Promise.all(MODELS.map((Model) => Model.countDocuments()));
  if (counts.some((count) => count > 0)) {
    console.log('Catalogue already has data - nothing added.');
    return;
  }
  const inserted = [];
  try {
    for (const Model of MODELS) {
      const docs = await Model.create(catalogue[Model.modelName], { ordered: true });
      inserted.push([Model, docs.map((doc) => doc._id)]);
      console.log(`Added ${docs.length} ${Model.collection.name}.`);
    }
  } catch (error) {
    // Remove only what this run added, so the next run can start clean.
    for (const [Model, ids] of inserted) await Model.deleteMany({ _id: { $in: ids } });
    throw error;
  }
};

run()
  .catch((error) => {
    console.error('Catalogue seed failed:', error.message);
    process.exitCode = 1;
  })
  .finally(() => (mongoose.connection.readyState ? disconnectDB() : null));
