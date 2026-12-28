import { useCallback } from 'react';
import { Link } from 'react-router-dom';
import BlogGrid from '../../components/blog/BlogGrid.jsx';
import { useDocumentTitle } from '../../hooks/useDocumentTitle.js';
import { useListParams } from '../../hooks/useListParams.js';
import { usePagedBlogs } from '../../hooks/usePagedBlogs.js';
import { listBookmarks } from '../../services/engagementService.js';

export default function Bookmarks() {
  const { page, setPage } = useListParams();
  useDocumentTitle('Saved articles | DevVerse');

  const fetcher = useCallback(() => listBookmarks({ page, limit: 9 }), [page]);
  const [state, retry] = usePagedBlogs(fetcher);

  const onBookmarkChange = () => {
    if (page > 1 && state.blogs.length === 1) setPage(page - 1);
    else retry();
  };
  return (
    <div>
      <h1 className="text-2xl font-bold">Saved articles</h1>
      <p className="mt-1 text-sm text-ink-500">Articles you bookmarked to read later.</p>
      <div className="mt-6">
        <BlogGrid
          state={state}
          onRetry={retry}
          page={page}
          onPageChange={setPage}
          onBookmarkChange={onBookmarkChange}
          emptyTitle="Nothing saved yet"
          emptyText="Tap the bookmark icon on any article to keep it here."
          emptyAction={
            <Link to="/explore" className="btn-primary">
              Explore articles
            </Link>
          }
        />
      </div>
    </div>
  );
}
