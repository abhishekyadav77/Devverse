import mongoose from 'mongoose';
import { setTimeout as delay } from 'node:timers/promises';
import { env } from '../config/env.js';
import Subscriber from '../models/Subscriber.js';
import Blog from '../models/Blog.js';
import { liveFilter } from '../services/blog.service.js';
import { unsubscribeToken } from '../controllers/newsletter.controller.js';
import { sendEmail } from '../services/email.service.js';

await mongoose.connect(env.mongoUri);
try {
  const day = new Date().toISOString().slice(0, 10);
  const posts = await Blog.find({
    ...liveFilter(),
    publishedAt: { $gt: new Date(Date.now() - 604800000), $lte: new Date() },
  })
    .sort({ likesCount: -1, publishedAt: -1 })
    .limit(5);
  if (posts.length)
    for await (const sub of Subscriber.find({ confirmedAt: { $ne: null } }).cursor()) {
      const text =
        posts.map((p) => p.title + '\n' + env.clientUrl + '/blog/' + p.slug).join('\n\n') +
        '\n\nUnsubscribe at ' +
        env.clientUrl +
        '/newsletter#unsubscribe/' +
        unsubscribeToken(sub._id) +
        '/' +
        sub._id;
      if (process.argv.includes('--send')) {
        await sendEmail({
          to: sub.email,
          subject: 'DevVerse weekly • ' + day,
          text,
          idempotencyKey: 'weekly-' + day + '-' + sub._id,
        });
        await delay(600);
      }
    }
  console.log(
    'Digest ' +
      (process.argv.includes('--send') ? 'completed' : 'dry run') +
      ' with ' +
      posts.length +
      ' posts',
  );
} finally {
  await mongoose.disconnect();
}
