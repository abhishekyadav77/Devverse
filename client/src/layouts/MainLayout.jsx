import { Outlet } from 'react-router-dom';
import Navbar from '../components/common/Navbar.jsx';
import Footer from '../components/common/Footer.jsx';

export default function MainLayout() {
  return (
    <div className="flex min-h-screen flex-col">
      <a className="sr-only focus:not-sr-only focus:p-3" href="#main">
        Skip to content
      </a>
      <Navbar />
      <main id="main" tabIndex={-1} className="min-w-0 flex-1">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
