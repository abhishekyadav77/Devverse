import { afterEach, test, expect, vi } from 'vitest';
import { render, screen, cleanup, fireEvent, act } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router-dom';
import { textLength, getProblems, emptyForm } from './utils/editor.js';
import ForgotPassword from './pages/public/ForgotPassword.jsx';
import BlogEditor from './components/editor/BlogEditor.jsx';
import Bookmarks from './pages/dashboard/Bookmarks.jsx';
import api from './services/api.js';
import { createBlog, updateBlog, unpublishBlog } from './services/blogService.js';
import { listBookmarks } from './services/engagementService.js';

vi.mock('./services/api.js', () => ({ default: { post: vi.fn().mockResolvedValue({}) } }));
vi.mock('./services/taxonomyService.js', () => ({ getCategories: async () => [], getTags: async () => [] }));
vi.mock('./services/blogService.js', () => ({
  createBlog: vi.fn(),
  updateBlog: vi.fn(),
  unpublishBlog: vi.fn(),
  publishBlog: vi.fn(),
}));
vi.mock('./services/engagementService.js', () => ({ listBookmarks: vi.fn() }));
vi.mock('./components/blog/BlogGrid.jsx', () => ({
  default: ({ state, onBookmarkChange }) => (
    <button onClick={() => onBookmarkChange('a', false)}>{state.blogs[0]?.title}</button>
  ),
}));
vi.mock('./context/ToastContext.jsx', () => {
  const toast = { success: vi.fn(), error: vi.fn() };
  return { useToast: () => toast };
});
vi.mock('./components/editor/EditorToolbar.jsx', () => ({ default: () => null }));
vi.mock('@tiptap/react', () => ({ useEditor: () => null, EditorContent: () => null }));
vi.mock('./components/common/ConfirmDialog.jsx', () => ({
  default: ({ open, onConfirm }) => (open ? <button onClick={onConfirm}>Confirm action</button> : null),
}));
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.useRealTimers();
});
function mount(element) {
  const router = createMemoryRouter([{ path: '*', element }]);
  render(<RouterProvider router={router} />);
  return router;
}
test('publication length decodes entities and preserves inline text', () => {
  expect(textLength('<p>A<strong>B</strong>&amp;</p><p>C</p>')).toBe(5);
  expect(
    getProblems({
      ...emptyForm,
      title: 'Valid title',
      category: 'a',
      coverImage: 'https://example.com',
      content: '&amp;'.repeat(49),
    }),
  ).toHaveLength(1);
});
test('email recovery asks for a code without exposing account existence', async () => {
  mount(<ForgotPassword />);
  fireEvent.change(screen.getByLabelText('Email'), { target: { value: 'user@example.com' } });
  fireEvent.click(screen.getByText('Send verification code'));
  expect(await screen.findByText('Verification code')).toBeTruthy();
  expect(api.post).toHaveBeenCalledWith('/auth/otp', { email: 'user@example.com', channel: 'email' });
});
test('draft autosave sends the most recent title once', async () => {
  vi.useFakeTimers();
  createBlog.mockResolvedValue({ _id: '1', slug: 'example' });
  mount(<BlogEditor />);
  const title = screen.getByPlaceholderText('Title');
  fireEvent.change(title, { target: { value: 'One' } });
  fireEvent.change(title, { target: { value: 'Two' } });
  await act(() => vi.advanceTimersByTimeAsync(3100));
  expect(createBlog).toHaveBeenCalledTimes(1);
  expect(createBlog.mock.calls[0][0].title).toBe('Two');
});
test('leaving unsaved live edits prompts, and unpublish precedes saving', async () => {
  vi.spyOn(window, 'confirm').mockReturnValue(false);
  unpublishBlog.mockResolvedValue({});
  updateBlog.mockResolvedValue({ slug: 'sample' });
  const router = mount(<BlogEditor initialBlog={{ _id: '1', status: 'published', title: 'Sample' }} />);
  fireEvent.change(screen.getByPlaceholderText('Title'), { target: { value: 'Pending' } });
  await act(() => router.navigate('/elsewhere'));
  expect(router.state.location.pathname).toBe('/');
  fireEvent.click(screen.getByText('Unpublish'));
  await act(async () => fireEvent.click(screen.getByText('Confirm action')));
  expect(unpublishBlog.mock.invocationCallOrder[0]).toBeLessThan(updateBlog.mock.invocationCallOrder[0]);
});
test('removing a bookmark refills the page', async () => {
  listBookmarks
    .mockResolvedValueOnce({ blogs: [{ title: 'First' }] })
    .mockResolvedValueOnce({ blogs: [{ title: 'Next' }] });
  mount(<Bookmarks />);
  fireEvent.click(await screen.findByText('First'));
  expect(await screen.findByText('Next')).toBeTruthy();
});
