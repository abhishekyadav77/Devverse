const OPTIONS = [
  { value: 'latest', label: 'Latest' },
  { value: 'popular', label: 'Popular' },
  { value: 'views', label: 'Most viewed' },
];

export default function SortTabs({ value, onChange }) {
  return (
    <div role="group" aria-label="Sort articles" className="inline-flex flex-wrap gap-4">
      {OPTIONS.map((o) => (
        <button
          key={o.value}
          type="button"
          aria-pressed={value === o.value}
          onClick={() => onChange(o.value)}
          className={`border-b-2 py-2 text-sm font-semibold transition-colors ${
            value === o.value
              ? 'border-brand-700 text-brand-700 dark:border-brand-300 dark:text-brand-300'
              : 'border-transparent text-ink-600 hover:text-brand-700 dark:text-ink-300'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}
