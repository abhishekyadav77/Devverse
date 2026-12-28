import { Link } from 'react-router-dom';
import Avatar from '../common/Avatar.jsx';
import StoryCover from './StoryCover.jsx';
import { formatDate } from '../../utils/format.js';

export default function FeaturedBlog({ blog }) {
  const url = '/blog/' + blog.slug;
  return (
    <article>
      <Link to={url} tabIndex={-1} aria-hidden="true" className="block">
        <StoryCover blog={blog} priority className="aspect-[16/9] sm:aspect-[36/17]" />
      </Link>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
        {blog.category && (
          <Link className="topic" to={'/category/' + blog.category.slug}>
            {blog.category.name}
          </Link>
        )}
        <span className="text-ink-500">{blog.readingTime} min read</span>
      </div>
      <h1 className="headline mt-2 max-w-[26ch] text-balance font-extrabold">
        <Link className="story-link" to={url}>
          {blog.title}
        </Link>
      </h1>
      <p className="mt-3 max-w-[62ch] text-lg leading-relaxed text-ink-600 dark:text-ink-300">
        {blog.subtitle || blog.excerpt}
      </p>
      <div className="mt-5 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm">
        {blog.author && (
          <Link
            to={'/author/' + blog.author.username}
            className="flex items-center gap-2 font-semibold hover:underline"
          >
            <Avatar src={blog.author.avatar} name={blog.author.name} />
            {blog.author.name}
          </Link>
        )}
        <time dateTime={blog.publishedAt} className="text-ink-500">
          {formatDate(blog.publishedAt)}
        </time>
      </div>
    </article>
  );
}
