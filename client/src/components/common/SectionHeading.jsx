import { Link } from 'react-router-dom';

export default function SectionHeading({ title, to, linkLabel = 'View all' }) {
  return (
    <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2 border-t-2 border-ink-900 pt-4 dark:border-ink-200">
      <h2 className="text-2xl font-bold sm:text-3xl">{title}</h2>
      {to && (
        <Link
          to={to}
          className="shrink-0 text-sm font-medium text-brand-700 hover:underline dark:text-brand-300"
        >
          {linkLabel} <span aria-hidden="true">→</span>
        </Link>
      )}
    </div>
  );
}
