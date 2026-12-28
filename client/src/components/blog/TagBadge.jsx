import { Link } from 'react-router-dom';

export default function TagBadge({ tag, count }) {
  return (
    <Link
      to={`/tag/${tag.slug}`}
      className="inline-flex items-center gap-1 py-1 text-sm text-ink-600 hover:underline dark:text-ink-300"
    >
      #{tag.name}
      {count != null && <span className="text-ink-500">{count}</span>}
    </Link>
  );
}
