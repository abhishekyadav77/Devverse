export default function EmptyState({ title, text, action }) {
  return (
    <div role="status" className="mx-auto max-w-md px-2 py-10 text-center sm:py-14">
      <p className="font-display text-2xl font-bold text-ink-900 dark:text-white">{title}</p>
      {text && <p className="mt-2 leading-relaxed text-ink-600 dark:text-ink-300">{text}</p>}
      {action && <div className="mt-5 flex justify-center">{action}</div>}
    </div>
  );
}
