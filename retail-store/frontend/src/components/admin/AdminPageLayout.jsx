import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../../api/axiosClient';

export default function AdminPageLayout({ children, stickyActionBar }) {
  const navigate = useNavigate();
  const [admin, setAdmin] = useState(null);

  useEffect(() => {
    let active = true;
    api.get('/api/auth/me')
      .then(({ data }) => {
        if (active) setAdmin(data.admin);
      })
      .catch((error) => {
        console.error('Could not load the admin profile:', error);
      });

    const handleProfileUpdate = (event) => setAdmin(event.detail);
    window.addEventListener('admin-profile-updated', handleProfileUpdate);
    return () => {
      active = false;
      window.removeEventListener('admin-profile-updated', handleProfileUpdate);
    };
  }, []);

  const logOut = () => {
    localStorage.removeItem('adminToken');
    navigate('/admin/login', { replace: true });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-40 border-b border-gray-200 bg-white">
        <nav className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-3 px-4">
          <Link to="/" className="flex items-center gap-2 text-base font-extrabold tracking-tight text-gray-900">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-900 text-sm font-black text-white">
              S
            </span>
            <span>Storefront</span>
          </Link>

          <div className="flex items-center gap-3">
            <span className="hidden text-xs font-medium text-gray-500 sm:inline">
              Admin
            </span>
            <details
              className="relative"
              onMouseEnter={(event) => {
                event.currentTarget.open = true;
              }}
              onMouseLeave={(event) => {
                event.currentTarget.open = false;
              }}
            >
              <summary
                aria-label="Open admin menu"
                className="flex h-10 w-10 cursor-pointer list-none items-center justify-center rounded-full border border-gray-200 bg-gray-50 text-gray-700 transition hover:bg-gray-100"
              >
                {admin?.avatarUrl ? (
                  <img
                    src={admin.avatarUrl}
                    alt=""
                    className="h-full w-full rounded-full object-cover"
                  />
                ) : (
                  <svg
                    aria-hidden="true"
                    viewBox="0 0 24 24"
                    className="h-5 w-5 fill-none stroke-current"
                    strokeWidth="1.8"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  >
                    <circle cx="12" cy="8" r="3.5" />
                    <path d="M5 20a7 7 0 0 1 14 0" />
                  </svg>
                )}
              </summary>
              <div className="absolute right-0 top-full z-[60] w-60 overflow-hidden rounded-xl border border-gray-200 bg-white py-2 shadow-xl">
                <p className="px-4 pb-2 pt-1 text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Admin tools
                </p>
                {admin?.email && (
                  <p className="truncate px-4 pb-2 text-xs text-gray-500">{admin.email}</p>
                )}
                <Link
                  to="/admin/profile"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Admin profile
                </Link>
                <Link
                  to="/admin/orders"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  All orders
                </Link>
                <Link
                  to="/admin/wishlist"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Out-of-stock wishlists
                </Link>
                <button
                  type="button"
                  onClick={logOut}
                  className="w-full border-t border-gray-100 px-4 py-2.5 text-left text-sm font-semibold text-rose-700 hover:bg-rose-50"
                >
                  Log out
                </button>
              </div>
            </details>
          </div>
        </nav>
      </header>

      {stickyActionBar && (
        <div className="sticky top-16 z-30 border-b border-gray-200 bg-white/95 shadow-sm backdrop-blur">
          {stickyActionBar}
        </div>
      )}

      {children}
    </div>
  );
}
