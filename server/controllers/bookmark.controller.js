import { transactional } from '../utils/transaction.js';
import Blog from '../models/Blog.js';
import Bookmark from '../models/Bookmark.js';
import { ApiError } from '../utils/ApiError.js';
import { asyncHandler } from '../utils/asyncHandler.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { parsePagination, buildPagination } from '../utils/pagination.js';
import { liveFilter } from '../services/blog.service.js';
import { populateCards } from '../services/listing.service.js';
import { findLiveBlog } from '../services/engagement.service.js';

export const bookmarkBlog = transactional(async (req) => {
  const blogId = req.params.id;
  await findLiveBlog(blogId);

  const key = { user: req.user._id, blog: blogId };
  if (!(await Bookmark.exists(key))) {
    await Bookmark.create(key);
    await Blog.updateOne({ _id: blogId }, { $inc: { bookmarksCount: 1 } });
  }
  return { bookmarked: true };
});

export const unbookmarkBlog = transactional(async (req) => {
  const blogId = req.params.id;
  if (!(await Blog.exists({ _id: blogId }))) throw ApiError.notFound('Article not found');

  const result = await Bookmark.deleteOne({ user: req.user._id, blog: blogId });
  if (result.deletedCount === 1) {
    await Blog.updateOne({ _id: blogId }, { $inc: { bookmarksCount: -1 } });
  }
  return { bookmarked: false };
});

// GET /api/users/bookmarks/ids  (lets every card show the right bookmark state)
export const getBookmarkIds = asyncHandler(async (req, res) => {
  const ids = await Bookmark.distinct('blog', { user: req.user._id });
  sendSuccess(res, { ids });
});

// GET /api/users/bookmarks?page=&limit=  (newest bookmark first, live posts only)
export const listBookmarks = asyncHandler(async (req, res) => {
  const pg = parsePagination(req.query, { defaultLimit: 9 });

  const [page] = await Bookmark.aggregate([
    { $match: { user: req.user._id } },
    { $sort: { createdAt: -1, _id: -1 } },
    {
      $lookup: {
        from: 'blogs',
        localField: 'blog',
        foreignField: '_id',
        pipeline: [{ $match: liveFilter() }, { $project: { _id: 1 } }],
        as: 'live',
      },
    },
    { $match: { 'live.0': { $exists: true } } },
    {
      $facet: {
        rows: [{ $skip: pg.skip }, { $limit: pg.limit }, { $project: { blog: 1 } }],
        counts: [{ $count: 'total' }],
      },
    },
  ]);
  const pageIds = page.rows.map((row) => row.blog);
  const blogs = pageIds.length
    ? await populateCards(Blog.find({ _id: { $in: pageIds }, ...liveFilter() }).select('-content'))
    : [];
  const byId = new Map(blogs.map((b) => [String(b._id), b]));
  const ordered = pageIds.map((id) => byId.get(String(id))).filter(Boolean);

  sendSuccess(res, { blogs: ordered }, 200, { pagination: buildPagination(pg, page.counts[0]?.total || 0) });
});
