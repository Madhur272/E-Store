import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Navbar({
  search,
  onSearchChange,
  onSearchSubmit,
  showSearch = false,
  categories,
  selectedCategories = null,
  onCategoryChange,
  onlyAvailable = false,
  onOnlyAvailableChange,
  mobileColumns,
  onMobileColumnsChange,
  desktopColumns,
  onDesktopColumnsChange,
  customer,
  cartCount = 0,
  onSignIn,
  onSignOut,
  onCartOpen,
}) {
  const showCatalogControls = Array.isArray(categories) && onCategoryChange;
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const allCategoriesSelected =
    selectedCategories === null || selectedCategories.length === categories?.length;

  const toggleCategory = (category) => {
    if (selectedCategories === null) {
      onCategoryChange(categories.filter((item) => item !== category));
      return;
    }

    const nextSelection = selectedCategories.includes(category)
      ? selectedCategories.filter((item) => item !== category)
      : [...selectedCategories, category];

    onCategoryChange(
      nextSelection.length === categories.length ? null : nextSelection
    );
  };

  const handleSearchSubmit = (event) => {
    event.preventDefault();
    onSearchSubmit?.(search);
  };

  return (
    <>
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3.5">
        <Link to="/" className="flex items-center gap-2 text-xl font-extrabold tracking-tight text-gray-900">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-gray-900 text-sm font-black text-white">
            S
          </span>
          <span>Storefront</span>
        </Link>

        <div className="flex items-center gap-3">
          {onCartOpen && (
            <button
              type="button"
              onClick={onCartOpen}
              aria-label={`Open cart, ${cartCount} items`}
              className="relative flex items-center gap-1.5 text-xs font-medium text-gray-600 hover:text-gray-900"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-5 w-5 fill-none stroke-current"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5L22 8H6" />
                <circle cx="10" cy="20" r="1" />
                <circle cx="18" cy="20" r="1" />
              </svg>
              <span className="hidden sm:inline">Cart</span>
              <span className="rounded-full bg-gray-900 px-1.5 py-0.5 text-[10px] text-white">
                {cartCount}
              </span>
            </button>
          )}

          {customer ? (
            <details
              className="relative"
              open={profileMenuOpen}
              onMouseEnter={() => setProfileMenuOpen(true)}
              onMouseLeave={() => setProfileMenuOpen(false)}
              onToggle={(event) => setProfileMenuOpen(event.currentTarget.open)}
            >
              <summary
                aria-label="Open account menu"
                className="flex cursor-pointer list-none items-center gap-2 rounded-full border border-gray-200 bg-white py-1 pl-1 pr-3 text-xs font-medium text-gray-700 hover:bg-gray-50"
              >
                {customer.avatarUrl ? (
                  <img
                    src={customer.avatarUrl}
                    alt=""
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gray-900 text-xs font-bold text-white">
                    {(customer.name || customer.email || 'A').charAt(0).toUpperCase()}
                  </span>
                )}
                <span className="max-w-28 truncate">
                  {customer.name || 'My account'}
                </span>
                <span aria-hidden="true">▾</span>
              </summary>
              <div className="absolute right-0 top-full z-50 w-64 overflow-hidden rounded-xl border border-gray-200 bg-white py-2 shadow-xl">
                <div className="border-b border-gray-100 px-4 pb-3 pt-2">
                  <p className="truncate text-sm font-semibold text-gray-900">
                    {customer.name || 'Customer profile'}
                  </p>
                  <p className="truncate text-xs text-gray-500">{customer.email}</p>
                  {customer.mobile && (
                    <p className="mt-1 text-xs text-gray-500">{customer.mobile}</p>
                  )}
                </div>
                <Link
                  to="/profile"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  My profile
                </Link>
                <Link
                  to="/wishlist"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Wishlisted items
                </Link>
                <Link
                  to="/orders"
                  className="block px-4 py-2.5 text-sm text-gray-700 hover:bg-gray-50"
                >
                  Order history
                </Link>
                <button
                  type="button"
                  onClick={onSignOut}
                  className="w-full border-t border-gray-100 px-4 py-2.5 text-left text-sm font-medium text-rose-700 hover:bg-rose-50"
                >
                  Log out
                </button>
              </div>
            </details>
          ) : onSignIn ? (
            <button
              type="button"
              onClick={onSignIn}
              className="text-xs font-medium text-gray-600 hover:text-gray-900"
            >
              Account
            </button>
          ) : null}
        </div>
      </div>

      {showSearch && (
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          className="mx-auto max-w-6xl px-4 pb-3"
        >
          <div className="relative mx-auto max-w-3xl">
            <input
              type="search"
              placeholder="Search products..."
              value={search}
              onChange={(event) => onSearchChange(event.target.value)}
              className="w-full rounded-full border border-gray-300 bg-gray-50 py-2.5 pl-4 pr-11 text-sm focus:border-gray-900 focus:bg-white focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Search products"
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full text-gray-500 hover:bg-gray-200 hover:text-gray-900"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                className="h-4 w-4 fill-none stroke-current"
                strokeWidth="2"
                strokeLinecap="round"
              >
                <circle cx="11" cy="11" r="7" />
                <path d="m16 16 4 4" />
              </svg>
            </button>
          </div>
        </form>
      )}

      {showCatalogControls && (
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-4 pb-3">
          <details className="relative">
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50">
              <span>Categories</span>
              <span className="text-gray-500">
                {allCategoriesSelected ? 'All' : `${selectedCategories.length} selected`}
              </span>
              <span aria-hidden="true">▾</span>
            </summary>
            <div className="absolute left-0 top-full z-50 mt-1 max-h-72 w-64 overflow-y-auto rounded-xl border border-gray-200 bg-white p-2 shadow-lg">
              <label className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm font-medium text-gray-800 hover:bg-gray-50">
                <input
                  type="checkbox"
                  checked={allCategoriesSelected}
                  onChange={() => onCategoryChange(null)}
                  className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
                />
                All categories
              </label>
              <div className="my-1 border-t border-gray-100" />
              {categories.map((category) => (
                <label
                  key={category}
                  className="flex cursor-pointer items-center gap-2 rounded-lg px-2 py-2 text-sm text-gray-700 hover:bg-gray-50"
                >
                  <input
                    type="checkbox"
                    checked={
                      selectedCategories === null ||
                      selectedCategories.includes(category)
                    }
                    onChange={() => toggleCategory(category)}
                    className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
                  />
                  {category}
                </label>
              ))}
            </div>
          </details>

          {onOnlyAvailableChange && (
            <label className="flex cursor-pointer select-none items-center gap-2 whitespace-nowrap text-xs font-medium text-gray-700">
              <input
                type="checkbox"
                checked={onlyAvailable}
                onChange={(event) => onOnlyAvailableChange(event.target.checked)}
                className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
              />
              In stock
            </label>
          )}

          <details className="relative ml-auto">
            <summary
              aria-label="Grid layout options"
              className="flex cursor-pointer list-none items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-xs font-medium text-gray-700 hover:bg-gray-50"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 16 16"
                className="h-4 w-4 fill-current"
              >
                <rect x="1" y="1" width="6" height="6" rx="1" />
                <rect x="9" y="1" width="6" height="6" rx="1" />
                <rect x="1" y="9" width="6" height="6" rx="1" />
                <rect x="9" y="9" width="6" height="6" rx="1" />
              </svg>
              Grid
              <span aria-hidden="true">▾</span>
            </summary>
            <div className="absolute right-0 top-full z-50 mt-1 w-56 rounded-xl border border-gray-200 bg-white p-3 shadow-lg">
              <fieldset className="lg:hidden">
                <legend className="mb-2 text-xs font-semibold text-gray-800">
                  Mobile columns
                </legend>
                <div className="space-y-1">
                  {[1, 2, 3].map((columns) => (
                    <label
                      key={columns}
                      className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <input
                        type="radio"
                        name="mobile-grid-columns"
                        value={columns}
                        checked={mobileColumns === columns}
                        onChange={() => onMobileColumnsChange(columns)}
                        className="border-gray-300 text-gray-900 focus:ring-gray-900"
                      />
                      {columns} per row
                    </label>
                  ))}
                </div>
              </fieldset>
              <fieldset className="hidden border-t border-gray-100 pt-3 lg:block">
                <legend className="mb-2 text-xs font-semibold text-gray-800">
                  Desktop columns
                </legend>
                <div className="space-y-1">
                  {[4, 6, 8].map((columns) => (
                    <label
                      key={columns}
                      className="flex cursor-pointer items-center gap-2 rounded px-1 py-1 text-sm text-gray-700 hover:bg-gray-50"
                    >
                      <input
                        type="radio"
                        name="desktop-grid-columns"
                        value={columns}
                        checked={desktopColumns === columns}
                        onChange={() => onDesktopColumnsChange(columns)}
                        className="border-gray-300 text-gray-900 focus:ring-gray-900"
                      />
                      {columns} per row
                    </label>
                  ))}
                </div>
              </fieldset>
            </div>
          </details>
        </div>
      )}
    </>
  );
}