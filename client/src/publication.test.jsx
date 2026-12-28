import { afterEach, expect, test, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import Navbar from './components/common/Navbar.jsx';
import Home from './pages/public/Home.jsx';
import { getHome } from './services/homeService.js';
import { ThemeProvider } from './context/ThemeContext.jsx';
import { ToastProvider } from './context/ToastContext.jsx';

vi.mock('./hooks/useAuth.js', () => ({ useAuth: () => ({ user: null, loading: false }) }));
vi.mock('./services/homeService.js', () => ({ getHome: vi.fn() }));
vi.mock('./components/blog/BookmarkButton.jsx', () => ({ default: () => null }));
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
});
const lead = {
  title: 'React State Management Without the Headache',
  slug: 'react',
  _id: '1',
  author: { name: 'Sofia Alvarez', username: 'sofia' },
  readingTime: 4,
  publishedAt: '2026-12-15',
};
const other = { ...lead, title: 'A Practical Guide to MongoDB Indexes', slug: 'indexes', _id: '2' };
const data = { featured: lead, trending: [other], latest: [other], authors: [], categories: [] };
function Destination() {
  const location = useLocation();
  return <p>{location.pathname + location.search}</p>;
}
function mount() {
  localStorage.setItem('devverse-theme', 'light');
  render(
    <MemoryRouter>
      <ThemeProvider>
        <ToastProvider>
          <Navbar />
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="*" element={<Destination />} />
          </Routes>
        </ToastProvider>
      </ThemeProvider>
    </MemoryRouter>,
  );
}
test('leads with the article and links to the reader without duplicating a trending story', async () => {
  getHome.mockResolvedValueOnce(data);
  mount();
  const heading = await screen.findByRole('heading', { level: 1 });
  expect(heading.textContent).toBe(lead.title);
  expect(screen.getAllByText(other.title)).toHaveLength(1);
  fireEvent.click(screen.getByText(lead.title));
  expect(await screen.findByText('/blog/react')).toBeTruthy();
});
test('shows loading, supports retry, and offers writing on an empty feed', async () => {
  getHome
    .mockRejectedValueOnce(Error('Offline'))
    .mockResolvedValueOnce({ ...data, featured: null, trending: [], latest: [] });
  mount();
  expect(screen.getByRole('status', { name: 'Loading articles' })).toBeTruthy();
  fireEvent.click(await screen.findByText('Try again'));
  expect(await screen.findByText('No articles published yet')).toBeTruthy();
  fireEvent.click(screen.getByText('Start writing'));
  expect(await screen.findByText('/dashboard/write')).toBeTruthy();
});
test('mobile search trims and encodes the query and dismisses the menu', async () => {
  getHome.mockResolvedValueOnce(data);
  mount();
  const button = screen.getByLabelText('Toggle menu');
  fireEvent.click(button);
  const field = screen.getAllByLabelText('Search articles').at(-1);
  fireEvent.change(field, { target: { value: ' React & JS ' } });
  fireEvent.submit(field.closest('form'));
  expect(await screen.findByText('/search?q=React%20%26%20JS')).toBeTruthy();
  expect(button.getAttribute('aria-expanded')).toBe('false');
});
test('the mobile menu closes on Escape', async () => {
  getHome.mockResolvedValueOnce(data);
  mount();
  await screen.findByText(lead.title);
  const button = screen.getByLabelText('Toggle menu');
  fireEvent.click(button);
  expect(button.getAttribute('aria-expanded')).toBe('true');
  fireEvent.keyDown(window, { key: 'Escape' });
  expect(button.getAttribute('aria-expanded')).toBe('false');
});
