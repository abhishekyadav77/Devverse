import Blog from '../models/Blog.js';
import Bookmark from '../models/Bookmark.js';
import Comment from '../models/Comment.js';
import CommentLike from '../models/CommentLike.js';
import Follow from '../models/Follow.js';
import Like from '../models/Like.js';
import Notification from '../models/Notification.js';
import User from '../models/User.js';
import { deleteBlogDependents } from './engagement.service.js';

export async function syncSuspensions() {
  for await (const user of User.find({ status: 'suspended' }).select('_id').cursor()) {
    await Blog.updateMany(
      { author: user._id, authorSuspended: { $ne: true } },
      { authorSuspended: true },
      { timestamps: false },
    );
  }
}

// Read the counter before counting rows. A concurrent counter change makes
// this compare-and-set fail, leaving the live value intact.
export async function recountCounters() {
  const report = {};
  for (const [model, field, source, key] of [
    [Blog, 'likesCount', Like, 'blog'],
    [Blog, 'commentsCount', Comment, 'blog'],
    [Blog, 'bookmarksCount', Bookmark, 'blog'],
    [Comment, 'likesCount', CommentLike, 'comment'],
    [Comment, 'repliesCount', Comment, 'parent'],
    [User, 'followersCount', Follow, 'following'],
    [User, 'followingCount', Follow, 'follower'],
  ]) {
    let fixed = 0;
    for await (const doc of model.find().select(field).lean().cursor()) {
      const count = await source.countDocuments({ [key]: doc._id });
      if (count === doc[field]) continue;
      const result = await model.updateOne(
        { _id: doc._id, [field]: doc[field] ?? { $exists: false } },
        { $set: { [field]: count } },
        { timestamps: false },
      );
      fixed += result.modifiedCount;
    }
    report[model.modelName + '.' + field] = fixed;
  }
  return report;
}

// Deletes accounts and everything they created or touched (used by the seed and smoke scripts)
export const purgeUsersAndContent = async (userIds) => {
  if (!userIds.length) return;

  const owned = await Blog.find({ author: { $in: userIds } }).distinct('_id');
  const parents = await Comment.find({ author: { $in: userIds } }).distinct('_id');
  if (
    await Comment.exists({
      author: { $nin: userIds },
      $or: [{ blog: { $in: owned } }, { parent: { $in: parents } }],
    })
  ) {
    throw new Error('Cleanup stopped to preserve comments from other accounts');
  }
  const blogIds = owned;
  for (const id of blogIds) await deleteBlogDependents(id);
  await Blog.deleteMany({ _id: { $in: blogIds } });

  const ownComments = parents;
  await CommentLike.deleteMany({ $or: [{ user: { $in: userIds } }, { comment: { $in: ownComments } }] });
  await Notification.deleteMany({ comment: { $in: ownComments } });
  await Comment.deleteMany({ $or: [{ _id: { $in: ownComments } }, { parent: { $in: ownComments } }] });

  await Promise.all([
    Like.deleteMany({ user: { $in: userIds } }),
    Bookmark.deleteMany({ user: { $in: userIds } }),
    Follow.deleteMany({ $or: [{ follower: { $in: userIds } }, { following: { $in: userIds } }] }),
    Notification.deleteMany({ $or: [{ recipient: { $in: userIds } }, { sender: { $in: userIds } }] }),
  ]);
  await User.deleteMany({ _id: { $in: userIds } });

  await recountCounters(); // other people's counters may have included the deleted rows
};
