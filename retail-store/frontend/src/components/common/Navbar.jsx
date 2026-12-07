import { Link } from 'react-router-dom';

export default function Navbar({ search, onSearchChange, showSearch = false }) {
  return (
    <div className="max-w-6xl mx-auto px-4 py-3.5 flex flex-wrap items-center justify-between gap-3">
      <Link to="/" className="text-xl font-extrabold tracking-tight text-gray-900">
        Storefront
      </Link>

      {showSearch && (
        <div className="flex-1 max-w-md min-w-[200px]">
          <input
            type="search"
            placeholder="Search products..."
            value={search}
            onChange={(e) => onSearchChange(e.target.value)}
            className="w-full rounded-full border border-gray-300 bg-gray-50 px-4 py-2 text-sm focus:bg-white focus:border-gray-900 focus:outline-none"
          />
        </div>
      )}

      <Link
        to="/admin"
        className="text-xs font-medium text-gray-500 hover:text-gray-900"
      >
        Seller Portal
      </Link>
    </div>
  );
}