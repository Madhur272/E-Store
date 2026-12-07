import { Link } from 'react-router-dom';
import Navbar from '../components/common/Navbar';
import StorefrontFooter from '../components/storefront/StorefrontFooter';

export default function AboutPage() {
  return (
    <div className="min-h-screen bg-gray-50">
      <header className="border-b border-gray-200 bg-white">
        <Navbar />
      </header>

      <main className="mx-auto max-w-3xl px-4 py-16">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
          About the store
        </p>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight text-gray-900 sm:text-4xl">
          A simpler way to shop
        </h1>
        <p className="mt-5 text-base leading-relaxed text-gray-600">
          Storefront brings the product catalog, stock availability, and shopping
          cart together in one place. Customers can save out-of-stock products to
          their wishlist and receive restock updates.
        </p>
        <Link
          to="/"
          className="mt-8 inline-flex rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white transition hover:bg-gray-700"
        >
          Browse products
        </Link>
      </main>

      <StorefrontFooter />
    </div>
  );
}
