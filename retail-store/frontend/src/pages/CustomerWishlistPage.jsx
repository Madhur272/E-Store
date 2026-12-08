import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosClient';
import CustomerPageLayout from '../components/customer/CustomerPageLayout';
import { useCustomer } from '../components/customer/CustomerContext';
import { getProductImageUrls } from '../utils/productImages';

export default function CustomerWishlistPage() {
  const { profile, authLoading, openSignIn, removeFromWishlist } = useCustomer();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [removingId, setRemovingId] = useState('');

  useEffect(() => {
    let active = true;
    if (!profile) {
      setLoading(false);
      setItems([]);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    api.get('/api/wishlist/mine')
      .then(({ data }) => {
        if (active) setItems(data.items || []);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message || 'Could not load your wishlist.'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [profile]);

  const handleRemove = async (productId) => {
    setRemovingId(productId);
    setError('');
    try {
      await removeFromWishlist(productId);
      setItems((currentItems) =>
        currentItems.filter(({ product }) => product._id !== productId)
      );
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || 'Could not remove this wishlist item.'
      );
    } finally {
      setRemovingId('');
    }
  };

  return (
    <CustomerPageLayout>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-extrabold text-gray-900">Wishlisted items</h1>
        <p className="mt-1 text-sm text-gray-600">
          Out-of-stock products you asked us to notify you about.
        </p>

        {authLoading || loading ? (
          <p className="py-16 text-center text-sm text-gray-500">Loading wishlist...</p>
        ) : !profile ? (
          <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="text-sm text-gray-600">Sign in to see your wishlisted items.</p>
            <button
              type="button"
              onClick={openSignIn}
              className="mt-4 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign in
            </button>
          </div>
        ) : error && items.length === 0 ? (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        ) : items.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-white p-10 text-center text-sm text-gray-500 shadow-sm">
            Your wishlist is empty.
          </p>
        ) : (
          <>
            {error && (
              <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
                {error}
              </p>
            )}
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {items.map(({ subscriptionId, product }) => (
                <article
                  key={subscriptionId}
                  className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition-all duration-200 hover:-translate-y-1 hover:border-gray-300 hover:shadow-lg"
                >
                  <Link
                    to={`/products/${product._id}`}
                    className="block h-48 bg-gray-100"
                  >
                    {getProductImageUrls(product)[0] && (
                      <img
                        src={getProductImageUrls(product)[0]}
                        alt={product.name}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </Link>
                  <div className="p-4">
                    <Link
                      to={`/products/${product._id}`}
                      className="line-clamp-1 text-sm font-bold text-gray-900 hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 text-sm font-semibold text-gray-700">
                      ₹{product.price.toLocaleString('en-IN')}
                    </p>
                    <div className="mt-4 flex items-center justify-between gap-3">
                      <span className="text-xs font-medium text-amber-700">
                        Restock alert active
                      </span>
                      <button
                        type="button"
                        disabled={removingId === product._id}
                        onClick={() => handleRemove(product._id)}
                        className="text-xs font-semibold text-rose-700 hover:text-rose-900 disabled:opacity-50"
                      >
                        {removingId === product._id ? 'Removing...' : 'Remove'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          </>
        )}
      </main>
    </CustomerPageLayout>
  );
}
