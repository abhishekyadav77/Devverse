import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import BlogGrid from '../../components/blog/BlogGrid.jsx';
import SortTabs from '../../components/blog/SortTabs.jsx';
import TagBadge from '../../components/blog/TagBadge.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useListParams } from '../../hooks/useListParams.js';
import { usePagedBlogs } from '../../hooks/usePagedBlogs.js';
import { listBlogs } from '../../services/blogService.js';
import { getCategories, getPopularTags } from '../../services/taxonomyService.js';

export default function Explore() {
  const { page, sort, setPage, setSort } = useListParams();
  const { hash } = useLocation();
  const [categories, setCategories] = useState([]);
  const [tags, setTags] = useState([]);
  useDocumentTitle('Explore | DevVerse');

  const fetcher = useCallback(() => listBlogs({ page, sort, limit: 9 }), [page, sort]);
  const [state, retry] = usePagedBlogs(fetcher);

  useEffect(() => {
    getCategories({ sort: 'popular' })
      .then(setCategories)
      .catch(() => {});
    getPopularTags()
      .then(setTags)
      .catch(() => {});
  }, []);

  // The navbar "Categories" link is /explore#categories
  useEffect(() => {
    if (hash === '#categories') document.getElementById('categories')?.scrollIntoView({ behavior: 'smooth' });
  }, [hash, categories.length]);

  return (
    <section className="container-page pt-7 sm:pt-10">
      <h1 className="text-4xl font-extrabold">Explore</h1>
      <p className="mt-2 text-ink-500">Browse articles by topic or sort the full collection below.</p>

      {categories.length > 0 && (
        <div id="categories" className="mt-8 scroll-mt-24">
          <h2 className="text-sm font-semibold text-ink-700 dark:text-ink-200">Browse by category</h2>
          <ul className="mt-2 grid gap-x-8 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((c) => (
              <li key={c._id}>
                <Link
                  to={`/category/${c.slug}`}
                  className="story-link flex items-center justify-between gap-2 border-b border-ink-100 py-2 text-sm font-semibold dark:border-ink-800"
                >
                  {c.name} <span className="text-ink-500">{c.postCount}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tags.length > 0 && (
        <div className="mt-6">
          <h2 className="text-sm font-semibold text-ink-700 dark:text-ink-200">Popular tags</h2>
          <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1">
            {tags.map((t) => (
              <li key={t._id}>
                <TagBadge tag={t} count={t.count} />
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-6 flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-2xl font-bold">Articles</h2>
        <SortTabs value={sort} onChange={setSort} />
      </div>

      <div className="mt-6">
        <BlogGrid
          state={state}
          onRetry={retry}
          page={page}
          onPageChange={setPage}
          emptyTitle="No articles published yet"
          emptyText="Be the first to share something."
          emptyAction={
            <Link to="/dashboard/write" className="btn-primary">
              Start writing
            </Link>
          }
        />
      </div>
    </section>
  );
}
