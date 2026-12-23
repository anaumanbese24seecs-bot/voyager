// Runs tasks that share a key one at a time within this process. Bookings use it so the
// availability check and the insert cannot interleave. Running several API instances
// would need a database-level lock instead.
const tails = new Map();

export const withLock = async (key, task) => {
  const previous = tails.get(key) || Promise.resolve();
  const run = previous.then(task);
  const tail = run.catch(() => {});
  tails.set(key, tail);
  try {
    return await run;
  } finally {
    if (tails.get(key) === tail) tails.delete(key);
  }
};
