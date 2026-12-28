import { createHash, randomBytes } from 'node:crypto';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import writers from './community.json' with { type: 'json' };
import User from '../models/User.js';
import Blog from '../models/Blog.js';
import Category from '../models/Category.js';
import Tag from '../models/Tag.js';
import { escapeHtml } from '../utils/escape.js';
import { slugify } from '../utils/slugify.js';
import { sanitizeContent } from '../utils/sanitize.js';
import { calcReadingTime, textFromHtml } from '../utils/text.js';
import { assertPublishable } from '../services/blog.service.js';

// Stable fixture IDs make retries safe without claiming accounts by email.
const id = (key) =>
  new mongoose.Types.ObjectId(
    createHash('sha256')
      .update('devverse-community-v1/' + key)
      .digest('hex')
      .slice(0, 24),
  );
const day = 86400000;
const now = Date.now();
const users = [];
const posts = [];
for (const [index, writer] of writers.entries()) {
  const { name, username, bio, articles, category, tags } = writer;
  const author = id('writer/' + username);
  users.push({
    _id: author,
    name,
    username,
    email: username + '@demo.devverse.test',
    bio: 'Demo contributor · ' + bio,
    role: 'user',
    createdAt: new Date(now - (60 + index) * day),
  });
  assert.equal(articles.length, 3);
  for (const [i, article] of articles.entries()) {
    const { title, subtitle, body, example, check } = article;
    assert(title && subtitle && body && example && check);
    const slug = slugify(title);
    const content = sanitizeContent(
      '<p>' +
        escapeHtml(subtitle) +
        '</p><p>' +
        escapeHtml(body) +
        '</p><pre><code>' +
        escapeHtml(example) +
        '</code></pre><p>' +
        escapeHtml(check) +
        '</p>',
    );
    const position = i * writers.length + index;
    const publishedAt = new Date(now - ((90 - position) * day) / 3);
    posts.push({
      _id: id('story/' + username + '/' + i),
      author,
      title,
      subtitle,
      slug,
      content,
      excerpt: subtitle,
      readingTime: calcReadingTime(textFromHtml(content)),
      coverImage: 'https://picsum.photos/seed/devverse-' + (position + 13) + '/1600/900',
      status: 'published',
      publishedAt,
      createdAt: publishedAt,
      modifiedAt: publishedAt,
      category,
      tags,
    });
  }
}
assert.equal(new Set(users.map((u) => u.username)).size, 30);
assert.equal(new Set(posts.map((p) => p.slug)).size, 90);

async function missing(session) {
  const existingUsers = await User.find({
    $or: [
      { _id: { $in: users.map((u) => u._id) } },
      { username: { $in: users.map((u) => u.username) } },
      { email: { $in: users.map((u) => u.email) } },
    ],
  })
    .session(session)
    .lean();
  const existingPosts = await Blog.find({
    $or: [{ _id: { $in: posts.map((p) => p._id) } }, { slug: { $in: posts.map((p) => p.slug) } }],
  })
    .session(session)
    .lean();
  for (const row of existingUsers) {
    const expected = users.find((u) => u._id.equals(row._id));
    assert(
      expected &&
        expected.email === row.email &&
        expected.username === row.username &&
        row.role === 'user' &&
        row.status === 'active',
      'Account conflict',
    );
  }
  for (const row of existingPosts) {
    const expected = posts.find((p) => p._id.equals(row._id));
    assert(
      expected &&
        expected.slug === row.slug &&
        expected.author.equals(row.author) &&
        existingUsers.some((u) => u._id.equals(row.author)),
      'Article conflict',
    );
  }
  return {
    accounts: users.filter((u) => !existingUsers.some((old) => old._id.equals(u._id))),
    articles: posts.filter((p) => !existingPosts.some((old) => old._id.equals(p._id))),
  };
}

async function taxonomy(Model, names, session) {
  const slugs = [...new Set(names.map(slugify))];
  const existing = await Model.find({ slug: { $in: slugs } })
    .session(session)
    .lean();
  const ids = new Map(existing.map((row) => [row.slug, row._id]));
  const additions = slugs
    .filter((slug) => !ids.has(slug))
    .map((slug) => ({
      slug,
      name: names.find((name) => slugify(name) === slug),
    }));
  if (additions.length) {
    for (const row of await Model.insertMany(additions, { session })) ids.set(row.slug, row._id);
  }
  return (name) => ids.get(slugify(name));
}

async function run() {
  const mode = process.argv[2];
  assert(['--local', '--check-configured', '--publish-configured'].includes(mode), 'Specify a target');
  const local = mode === '--local';
  const uri = local
    ? 'mongodb://127.0.0.1:27017/devverse_community_preview'
    : (await import('../config/env.js')).env.mongoUri;
  await mongoose.connect(uri, { autoIndex: local, autoCreate: local, serverSelectionTimeoutMS: 12000 });
  if (local) await Promise.all([User.init(), Blog.init(), Category.init(), Tag.init()]);
  const plan = await missing(null);
  console.log('Missing writers:', plan.accounts.length, 'Missing posts:', plan.articles.length);
  if (mode === '--check-configured' || !(plan.accounts.length + plan.articles.length)) return;

  // insertMany skips save hooks. Hash independent random credentials before opening a transaction.
  const passwords = new Map();
  for (const u of plan.accounts) {
    passwords.set(u.username, await bcrypt.hash(randomBytes(32).toString('hex'), 12));
  }
  async function insert(session) {
    const { accounts, articles } = await missing(session);
    const categoryId = await taxonomy(
      Category,
      articles.map((p) => p.category),
      session,
    );
    const tagId = await taxonomy(
      Tag,
      articles.flatMap((p) => p.tags),
      session,
    );
    const blogs = articles.map((p) => {
      const blog = { ...p, category: categoryId(p.category), tags: p.tags.map(tagId) };
      assertPublishable(blog);
      return blog;
    });
    if (accounts.length)
      await User.insertMany(
        accounts.map((u) => ({
          ...u,
          password: passwords.get(u.username),
        })),
        { session },
      );
    if (blogs.length) await Blog.insertMany(blogs, { session });
    const remaining = await missing(session);
    assert.equal(remaining.accounts.length + remaining.articles.length, 0);
    return [accounts.length, blogs.length];
  }
  const [added, published] = local
    ? await insert(null)
    : await mongoose.connection.transaction(insert, { writeConcern: { w: 'majority' } });
  console.log('Added writers:', added, 'Published posts:', published);
}

try {
  await run();
} catch (error) {
  console.error(
    'Community import stopped:',
    error.name,
    error.code ?? '',
    error.name === 'AssertionError' ? error.message : '',
  );
  process.exitCode = 1;
} finally {
  await mongoose.disconnect();
}
