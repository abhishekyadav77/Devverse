import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { env } from '../config/env.js';
import Blog from '../models/Blog.js';
import { recordView } from './stats.service.js';

const viewSchema = new mongoose.Schema({ _id: String, expires: { type: Date, expires: 0 } });
export const View = mongoose.model('View', viewSchema);
const bots =
  /bot|crawl|spider|slurp|preview|embedly|headless|facebookexternalhit|curl|wget|python-requests|httpclient/i;

export async function countView(req, res, blogId) {
  const agent = req.get('user-agent');
  if (!agent || bots.test(agent)) return false;
  let viewer = req.user?._id || req.cookies?.viewer;
  if (!viewer || (!req.user && !/^[a-f0-9]{32}$/.test(viewer))) {
    viewer = crypto.randomBytes(16).toString('hex');
    res.cookie('viewer', viewer, { secure: env.isProd, httpOnly: true, sameSite: 'lax', maxAge: 1800000 });
  }
  const _id = crypto
    .createHmac('sha256', env.jwtSecret)
    .update(viewer + ':' + blogId)
    .digest('hex');
  try {
    return await mongoose.connection.transaction(async () => {
      const now = new Date();
      const previous = await View.findById(_id);
      if (previous?.expires > now) return false;
      await View.updateOne({ _id }, { expires: new Date(now.getTime() + 1800000) }, { upsert: true });
      const result = await Blog.updateOne({ _id: blogId }, { $inc: { views: 1 } }, { timestamps: false });
      if (!result.matchedCount) throw new Error('Article no longer exists');
      await recordView();
      return true;
    });
  } catch (err) {
    if (err.code !== 11000) console.error('View recording failed', err.name);
    return false;
  }
}
