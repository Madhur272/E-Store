import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosClient';
import AdminPageLayout from '../components/admin/AdminPageLayout';
import { getProductImageUrls } from '../utils/productImages';

export default function AdminWishlistPage() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/api/wishlist/demand')
      .then(({ data }) => {
        if (active) {
          setItems(
            data.filter(
              ({ product }) => product && product.stockQuantity === 0
            )
          );
        }
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              'Could not load out-of-stock wishlist demand.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  return (
    <AdminPageLayout>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-extrabold text-gray-900">
          Out-of-stock wishlists
        </h1>
        <div className="mt-1 flex flex-wrap items-center justify-between gap-3">
          <p className="text-sm text-gray-600">
            Products with active restock requests from customers.
          </p>
          <Link
            to="/admin"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Return to inventory
          </Link>
        </div>

        {loading ? (
          <p className="py-16 text-center text-sm text-gray-500">Loading wishlist demand...</p>
        ) : error ? (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        ) : items.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
            There are no active restock requests for out-of-stock products.
          </p>
        ) : (
          <div className="mt-6 space-y-3">
            {items.map(({ _id, product, waitingCount }) => {
              const imageUrl = getProductImageUrls(product)[0];
              return (
                <article
                  key={_id}
                  className="flex items-center gap-4 rounded-2xl border border-gray-100 bg-white p-4 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md"
                >
                  {imageUrl ? (
                    <img
                      src={imageUrl}
                      alt=""
                      className="h-16 w-16 flex-shrink-0 rounded-xl bg-gray-100 object-cover"
                    />
                  ) : (
                    <div className="h-16 w-16 flex-shrink-0 rounded-xl bg-gray-100" />
                  )}
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/products/${product._id}`}
                      className="block truncate text-sm font-bold text-gray-900 hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 text-xs text-gray-500">
                      {product.sku} · ₹{product.price.toLocaleString('en-IN')}
                    </p>
                  </div>
                  <span className="flex-shrink-0 rounded-full bg-amber-100 px-3 py-1.5 text-xs font-semibold text-amber-900">
                    {waitingCount} waiting
                  </span>
                </article>
              );
            })}
          </div>
        )}
      </main>
    </AdminPageLayout>
  );
}
