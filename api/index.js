import { env } from '../server/src/config/env.js';
import { connectDB } from '../server/src/config/db.js';
import { createApp } from '../server/src/app.js';
import { seedTemplatesIfEmpty } from '../server/src/services/template.service.js';

// Vercel serves the built React app from client/dist; the function handles /api and /uploads.
if (process.env.SERVE_FRONTEND === undefined) {
  process.env.SERVE_FRONTEND = 'false';
}

const app = createApp();
let readyPromise = null;

async function ensureReady() {
  if (!readyPromise) {
    readyPromise = (async () => {
      await connectDB(env.MONGODB_URI);
      if (env.AUTO_SEED_TEMPLATES) {
        await seedTemplatesIfEmpty();
      }
    })().catch((err) => {
      readyPromise = null;
      throw err;
    });
  }
  return readyPromise;
}

export default async function handler(req, res) {
  await ensureReady();
  return app(req, res);
}
