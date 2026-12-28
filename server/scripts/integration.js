// Isolated, loopback-only replica set. Never inherit deployment credentials.
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { randomBytes } from 'node:crypto';
import mongoose from 'mongoose';
import assert from 'node:assert/strict';
import { setTimeout as pause } from 'node:timers/promises';

async function freePort() {
  const socket = createServer().listen(0, '127.0.0.1');
  await once(socket, 'listening');
  const port = socket.address().port;
  socket.close();
  return port;
}

const dir = await mkdtemp(join(tmpdir(), 'devverse-test-'));
const port = await freePort();
const host = '127.0.0.1:' + port;
const url = 'mongodb://' + host + '/test';
const db = spawn(
  'mongod',
  [
    '--dbpath',
    dir,
    '--port',
    String(port),
    '--bind_ip',
    '127.0.0.1',
    '--replSet',
    'test',
    '--oplogSize',
    '50',
    '--logpath',
    join(dir, 'mongo.log'),
  ],
  { windowsHide: true, stdio: 'ignore' },
);
const client = new mongoose.mongo.MongoClient(url + '?directConnection=true', {
  serverSelectionTimeoutMS: 15000,
});
let http;
try {
  await once(db, 'spawn');
  await client.connect();
  await client.db('admin').command({ replSetInitiate: { _id: 'test', members: [{ _id: 0, host }] } });
  Object.assign(process.env, {
    MONGO_URI: url + '?replicaSet=test',
    NODE_ENV: 'test',
    JWT_SECRET: randomBytes(48).toString('hex'),
    CLIENT_URL: 'http://localhost:5173',
    RESEND_API_KEY: 'mock',
    EMAIL_FROM: 'test@example.com',
    TWOFACTOR_API_KEY: 'mock',
    TWOFACTOR_TEMPLATE: '',
    CLOUDINARY_API_KEY: '',
    CLOUDINARY_API_SECRET: '',
    CLOUDINARY_CLOUD_NAME: '',
  });
  const localFetch = globalThis.fetch;
  let emailText;
  globalThis.fetch = async (endpoint, options) => {
    const url = new URL(endpoint);
    if (url.hostname === '127.0.0.1') return localFetch(endpoint, options);
    if (url.hostname === 'api.resend.com') {
      emailText = JSON.parse(options.body).text;
      return Response.json({ id: 'test' });
    }
    if (url.hostname === '2factor.in')
      return Response.json(
        url.pathname.includes('/VERIFY/')
          ? { Status: 'Success', Details: url.pathname.endsWith('/123456') ? 'OTP Matched' : 'Mismatch' }
          : { Status: 'Success', Details: 'mock-session' },
      );
    throw new Error('External access disabled');
  };
  const preview = process.argv.includes('--preview');
  if (preview) {
    const seed = spawn(process.execPath, ['seed/seed.js'], {
      stdio: ['ignore', 'ignore', 'inherit'],
      windowsHide: true,
    });
    assert.equal((await once(seed, 'exit'))[0], 0);
    process.env.NODE_ENV = 'production';
    process.env.CLIENT_URL = 'https://localhost';
  }
  const { default: app } = await import('../app.js');
  const { connectDB } = await import('../config/db.js');
  await connectDB();
  await Promise.all(Object.values(mongoose.models).map((m) => m.init()));
  const { ensureDefaultCategories } = await import('../services/category.service.js');
  await ensureDefaultCategories();
  http = app.listen(0, '127.0.0.1');
  await once(http, 'listening');
  const base = 'http://127.0.0.1:' + http.address().port;
  if (preview) {
    console.log('Preview at ' + base);
    await pause(150000);
  } else {
    const smoke = spawn(process.execPath, ['scripts/smoke.js'], {
      stdio: 'inherit',
      env: { ...process.env, SMOKE_BASE_URL: base },
      windowsHide: true,
    });
    assert.equal((await once(smoke, 'exit'))[0], 0);
    const User = mongoose.model('User');
    const user = await User.create({
      name: 'Example',
      username: 'example',
      email: 'tester@example.com',
      password: 'Example1234',
    });
    const { email } = user;
    const post = (path, payload, cookie = '') =>
      fetch(base + '/api/' + path, {
        method: 'POST',
        headers: { 'content-type': 'application/json', 'X-Requested-With': 'XMLHttpRequest', cookie },
        body: JSON.stringify(payload),
      });
    const login = await post('auth/login', { email, password: 'Example1234' });
    const cookie = login.headers.get('set-cookie').split(';')[0];
    assert.equal(
      (await post('auth/phone', { phone: '9000000000', currentPassword: 'Example1234' }, cookie)).status,
      200,
    );
    assert.equal((await post('auth/phone/confirm', { code: '000000' }, cookie)).status, 400);
    assert.equal((await post('auth/phone/confirm', { code: '123456' }, cookie)).status, 200);
    for (const channel of ['sms', 'email']) {
      assert.equal((await post('auth/otp', { email, channel })).status, 202);
      for (let i = 0; i < 100; i++) {
        const state = await User.findById(user.id).select('+otp');
        if (state.otp?.session || state.otp?.hash) break;
        await pause(20);
      }
      const code = channel === 'sms' ? '123456' : emailText.match(/\d{6}/)[0];
      const payload = { email, password: 'Updated1234', code };
      assert.equal((await post('auth/otp/reset', payload)).status, 200);
      assert.equal((await post('auth/otp/reset', payload)).status, 400);
    }
    assert.equal((await fetch(base + '/api/auth/me', { headers: { cookie } })).status, 401);
    assert.equal((await post('newsletter', { email })).status, 201);
    const confirm = emailText.match(/[a-f0-9]{64}/)[0];
    assert.equal((await post('newsletter/confirm', { token: confirm })).status, 200);
    const sub = await mongoose.model('Subscriber').findOne({ email });
    const { unsubscribeToken } = await import('../controllers/newsletter.controller.js');
    assert.equal(
      (await post('newsletter/unsubscribe', { id: sub.id, token: unsubscribeToken(sub.id) })).status,
      200,
    );
    const Blog = mongoose.model('Blog');
    const article = await Blog.create({
      title: 'Test article',
      slug: 'test-article',
      author: user._id,
      status: 'published',
      publishedAt: new Date(),
    });
    const articleUrl = base + '/api/blogs/test-article';
    const reader = await fetch(articleUrl);
    const viewer = reader.headers.get('set-cookie').split(';')[0];
    await fetch(articleUrl, { headers: { cookie: viewer } });
    await fetch(articleUrl, { headers: { 'user-agent': 'Googlebot' } });
    await fetch(articleUrl);
    assert.equal((await Blog.findById(article._id)).views, 2);
    const session = await post('auth/login', { email, password: 'Updated1234' });
    const currentCookie = session.headers.get('set-cookie').split(';')[0];
    const drafts = await Promise.all(
      [1, 2].map(() => post('blogs', { title: 'Concurrent draft' }, currentCookie)),
    );
    assert.deepEqual(
      drafts.map((r) => r.status),
      [201, 201],
    );
    const slugs = await Promise.all(drafts.map(async (r) => (await r.json()).data.blog.slug));
    assert.notEqual(slugs[0], slugs[1]);
    const saves = await Promise.all(
      [1, 2, 3].map(() => post('blogs/' + article.id + '/bookmark', {}, currentCookie)),
    );
    assert.deepEqual(
      saves.map((r) => r.status),
      [200, 200, 200],
    );
    assert.equal((await Blog.findById(article.id)).bookmarksCount, 1);
    const comments = mongoose.model('Comment');
    const parent = await comments.create({
      blog: article.id,
      author: user.id,
      content: 'Top comment',
      repliesCount: 12,
    });
    await comments.insertMany(
      Array.from({ length: 12 }, (_, i) => ({
        blog: article.id,
        author: user.id,
        content: 'Reply ' + i,
        parent: parent.id,
      })),
    );
    const replies = await fetch(base + '/api/comments/' + parent.id + '/replies?page=2');
    assert.equal((await replies.json()).data.replies.length, 2);
    const { replacePassword } = await import('../controllers/auth.controller.js');
    const token = user.createPasswordResetToken();
    await user.save();
    const match = { resetPasswordToken: user.resetPasswordToken, resetPasswordExpires: { $gt: new Date() } };
    const results = await Promise.allSettled([
      replacePassword(match, 'Example2345'),
      replacePassword(match, 'Example3456'),
    ]);
    assert.equal(results.filter((r) => r.status === 'fulfilled').length, 1);
    assert.ok(token);
    console.log('Concurrent reset check passed');
  }
} finally {
  http?.close();
  await mongoose.disconnect();
  await client
    .db('admin')
    .command({ shutdown: 1, force: true, timeoutSecs: 1 })
    .catch(() => {});
  await client.close();
  if (db.pid && db.exitCode === null) await Promise.race([once(db, 'exit'), pause(3000)]);
  if (db.pid && db.exitCode === null) db.kill();
  await rm(dir, { recursive: true, force: true, maxRetries: 6 });
}
