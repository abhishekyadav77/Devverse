import DailyStat from '../models/DailyStat.js';
export const recordView = () =>
  DailyStat.updateOne(
    { date: new Date().toISOString().slice(0, 10) },
    { $inc: { views: 1 } },
    { upsert: true },
  );
