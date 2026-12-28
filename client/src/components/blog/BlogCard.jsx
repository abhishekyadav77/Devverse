import { Link } from 'react-router-dom';
import { Eye, Heart } from 'lucide-react';
import Avatar from '../common/Avatar.jsx';
import BookmarkButton from './BookmarkButton.jsx';
import { formatCount, formatDate } from '../../utils/format.js';
import StoryCover from './StoryCover.jsx';

export default function BlogCard({ blog, onBookmarkChange }) {
  const url = `/blog/${blog.slug}`;
  return (
    <article className="flex min-w-0 flex-col">
      <Link to={url} tabIndex={-1} aria-hidden="true">
        <StoryCover blog={blog} className="aspect-[16/9]" />
      </Link>
      <div className="flex flex-1 flex-col pt-4">
        {blog.category && (
          <Link to={`/category/${blog.category.slug}`} className="topic self-start text-sm">
            {blog.category.name}
          </Link>
        )}
        <h3 className="mt-1.5 text-[1.4rem] font-bold leading-tight">
          <Link to={url} className="story-link">
            {blog.title}
          </Link>
        </h3>
        <p className="mt-2 leading-relaxed text-ink-600 dark:text-ink-300">{blog.excerpt}</p>

        <div className="story-meta mt-auto pt-5">
          <div className="flex items-center gap-2.5">
            <Avatar src={blog.author?.avatar} name={blog.author?.name} />
            <div className="min-w-0 text-xs">
              <Link
                to={`/author/${blog.author?.username}`}
                className="block font-semibold text-ink-800 hover:underline dark:text-ink-100"
              >
                {blog.author?.name}
              </Link>
              <span className="text-ink-500">
                {formatDate(blog.publishedAt)} &middot; {blog.readingTime} min read
              </span>
            </div>
          </div>
          <div className="mt-2 flex items-center justify-between border-b border-ink-200 pb-2 dark:border-ink-800">
            <p className="flex items-center gap-4 text-xs text-ink-500">
              <span className="flex items-center gap-1.5">
                <Heart aria-hidden="true" size={14} />
                <span className="sr-only">Likes</span> {formatCount(blog.likesCount)}
              </span>
              <span className="flex items-center gap-1.5">
                <Eye aria-hidden="true" size={14} />
                <span className="sr-only">Views</span> {formatCount(blog.views)}
              </span>
            </p>
            <BookmarkButton blogId={blog._id} onChange={onBookmarkChange} />
          </div>
        </div>
      </div>
    </article>
  );
}
