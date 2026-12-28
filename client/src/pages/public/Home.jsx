import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import AuthorCard from '../../components/blog/AuthorCard.jsx';
import BlogCard from '../../components/blog/BlogCard.jsx';
import FeaturedBlog from '../../components/blog/FeaturedBlog.jsx';
import NewsletterSection from '../../components/blog/NewsletterSection.jsx';
import EmptyState from '../../components/common/EmptyState.jsx';
import SectionHeading from '../../components/common/SectionHeading.jsx';
import { Skeleton, BlogCardSkeleton } from '../../components/common/Skeleton.jsx';
import { getHome } from '../../services/homeService.js';
import { useSeo } from '../../hooks/useSeo.js';

function TrendingList({ blogs }) {
  return (
    <aside
      aria-labelledby="trending"
      className="lg:self-start lg:border-l lg:border-ink-200 lg:pl-8 dark:lg:border-ink-800"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="trending" className="text-2xl font-bold">
          Trending now
        </h2>
        <Link className="topic text-sm" to="/explore?sort=views">
          View all
        </Link>
      </div>
      <ol className="mt-3 divide-y divide-ink-200 border-t border-ink-200 dark:divide-ink-800 dark:border-ink-800">
        {blogs.map((blog, i) => (
          <li key={blog._id} className="flex items-baseline gap-4 py-5 last:pb-0 xl:py-6">
            <span
              aria-hidden="true"
              className="shrink-0 whitespace-nowrap font-mono text-sm text-brand-700 dark:text-brand-300"
            >
              {String(i + 1).padStart(2, '0')}
            </span>
            <div>
              <h3 className="text-xl font-bold leading-tight">
                <Link className="story-link" to={'/blog/' + blog.slug}>
                  {blog.title}
                </Link>
              </h3>
              <p className="mt-2 text-sm text-ink-500">
                {blog.author?.name} &middot; {blog.readingTime} min read
              </p>
            </div>
          </li>
        ))}
      </ol>
    </aside>
  );
}
function HomeSkeleton() {
  return (
    <div role="status" aria-label="Loading articles">
      <div className="lead-grid">
        <div>
          <Skeleton className="aspect-video sm:aspect-[36/17]" />
          <Skeleton className="mt-6 h-10 w-5/6" />
          <Skeleton className="mt-3 h-8 w-2/3" />
        </div>
        <div className="space-y-6">
          {[1, 2, 3, 4].map((n) => (
            <Skeleton key={n} className="h-20" />
          ))}
        </div>
      </div>
      <div className="story-grid mt-12">
        {[1, 2, 3].map((n) => (
          <BlogCardSkeleton key={n} />
        ))}
      </div>
    </div>
  );
}

export default function Home() {
  useSeo({
    description:
      'DevVerse is where developers publish what they learn, build in public, and find writing that makes them better at the craft.',
    path: '/',
  });

  const [state, setState] = useState({
    loading: true,
    data: null,
    error: '',
  });

  const load = useCallback(() => {
    setState((s) => ({ ...s, loading: true, error: '' }));

    getHome()
      .then((data) => setState({ loading: false, data, error: '' }))
      .catch((err) =>
        setState({
          loading: false,
          data: null,
          error: err.message,
        }),
      );
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const { data } = state;
  const hasPosts = !!data?.featured;

  const categories = data?.categories.filter((cat) => cat.postCount > 0) || [];
  const trending = data?.trending || [];
  // A recent story can also trend. Give the remaining stories the available slots.
  const latest = data?.latest.filter((post) => !trending.some((item) => item._id === post._id)) || [];
  return (
    <div className="container-page space-y-12 pt-6 sm:space-y-16 sm:pt-10">
      {state.loading && <HomeSkeleton />}
      {state.error && (
        <EmptyState
          title="Could not load articles"
          text={state.error}
          action={
            <button className="btn-primary" onClick={load}>
              Try again
            </button>
          }
        />
      )}
      {data && !hasPosts && (
        <EmptyState
          title="No articles published yet"
          text="Share the first tutorial or project on DevVerse."
          action={
            <Link to="/dashboard/write" className="btn-primary">
              Start writing
            </Link>
          }
        />
      )}
      {hasPosts && (
        <div className={trending.length ? 'lead-grid' : 'mx-auto max-w-3xl'}>
          <FeaturedBlog blog={data.featured} />
          {trending.length > 0 && <TrendingList blogs={trending} />}
        </div>
      )}
      {latest.length > 0 && (
        <section>
          <SectionHeading title="Latest articles" to="/explore" linkLabel="All articles" />
          <div className={latest.length === 2 ? 'grid gap-8 sm:grid-cols-2' : 'story-grid latest-stories'}>
            {latest.map((blog) => (
              <BlogCard blog={blog} key={blog._id} />
            ))}
          </div>
        </section>
      )}
      {categories.length > 0 && (
        <section>
          <SectionHeading title="Topics" to="/explore#categories" linkLabel="All categories" />
          <ul className="grid gap-x-10 sm:grid-cols-2 lg:grid-cols-3">
            {categories.map((cat) => (
              <li key={cat._id}>
                <Link
                  to={'/category/' + cat.slug}
                  className="story-link flex items-center justify-between gap-3 border-b border-ink-100 py-3 font-semibold dark:border-ink-800"
                >
                  {cat.name}
                  <span className="font-mono text-sm text-ink-500">{cat.postCount}</span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
      {data?.authors.length > 0 && (
        <section>
          <SectionHeading title="Writers" />
          <div className="grid gap-x-8 gap-y-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.authors.map((author) => (
              <AuthorCard key={author._id} author={author} />
            ))}
          </div>
        </section>
      )}
      {data && <NewsletterSection />}
    </div>
  );
}
