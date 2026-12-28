import Blog from '../models/Blog.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { parsePagination, buildPagination } from '../utils/pagination.js';
import { escapeRegex } from '../utils/regex.js';
import { liveFilter } from '../services/blog.service.js';
import { resolveSort, populateCards } from '../services/listing.service.js';

const MIN_QUERY = 2;

// GET /api/search?q=react&sort=latest|popular|views&page=&limit=
export const searchBlogs = asyncHandler(async (req, res) => {
  const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 100) : '';
  const pg = parsePagination(req.query, { defaultLimit: 10 });

  if (q.length < MIN_QUERY) {
    return sendSuccess(res, { blogs: [], query: q }, 200, { pagination: buildPagination(pg, 0) });
  }

  const regex = new RegExp(escapeRegex(q), 'i');

  // Merge matching branches inside MongoDB so only one page crosses the network.
  const live = liveFilter();
  const fields = { _id: 1, likesCount: 1, views: 1, publishedAt: 1, commentsCount: 1 };
  const related = (coll, foreignField, match) => ({
    $unionWith: {
      coll,
      pipeline: [
        { $match: match },
        {
          $lookup: {
            from: 'blogs',
            localField: '_id',
            foreignField,
            pipeline: [{ $match: live }, { $project: fields }],
            as: 'article',
          },
        },
        { $unwind: '$article' },
        { $replaceWith: '$article' },
      ],
    },
  });
  const [page] = await Blog.aggregate([
    { $match: { ...live, $text: { $search: q } } },
    { $project: fields },
    {
      $unionWith: {
        coll: 'blogs',
        pipeline: [
          { $match: { ...live, $or: [{ title: regex }, { subtitle: regex }] } },
          { $project: fields },
        ],
      },
    },
    related('tags', 'tags', { name: regex }),
    related('categories', 'category', { name: regex }),
    related('users', 'author', { status: 'active', $or: [{ name: regex }, { username: regex }] }),
    { $group: { _id: '$_id', hit: { $first: '$$ROOT' } } },
    { $replaceWith: '$hit' },
    { $sort: resolveSort(req.query.sort) },
    { $facet: { rows: [{ $skip: pg.skip }, { $limit: pg.limit }], counts: [{ $count: 'total' }] } },
  ])
    .allowDiskUse(true)
    .option({ maxTimeMS: 10000 });
  const total = page.counts[0]?.total || 0;
  const cards = await populateCards(
    Blog.find({ ...live, _id: { $in: page.rows.map((hit) => hit._id) } }).select('-content'),
  );
  const byId = new Map(cards.map((card) => [String(card._id), card]));
  const blogs = page.rows.map((hit) => byId.get(String(hit._id))).filter(Boolean);
  sendSuccess(res, { blogs, query: q }, 200, { pagination: buildPagination(pg, total) });
});
