import { useState } from 'react';
import api from '../../api/axiosClient';

export default function NotifyModal({ product, onClose }) {
  const [customerEmail, setCustomerEmail] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');

  if (!product) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setError('');

    try {
      const { data } = await api.post('/api/wishlist/subscribe', {
        productId: product._id,
        customerEmail: customerEmail.trim(),
        customerName: customerName.trim() || 'Customer',
      });
      setSuccessMsg(data.message || 'You are on the list! We will email you once restocked.');
    } catch (err) {
      setError(err.response?.data?.message || 'Could not subscribe. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl sm:rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-3">
            <img
              src={product.imageUrl}
              alt={product.name}
              className="h-14 w-14 rounded-xl object-cover bg-gray-100 border"
            />
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wide text-amber-700 bg-amber-50 px-2 py-0.5 rounded-full">
                Out of Stock
              </span>
              <h2 className="mt-1 text-base font-bold text-gray-900 line-clamp-1">
                {product.name}
              </h2>
              <p className="text-xs text-gray-500">₹{product.price.toLocaleString('en-IN')}</p>
            </div>
          </div>

          <button
            onClick={onClose}
            aria-label="Close modal"
            className="text-gray-400 hover:text-gray-700 text-2xl leading-none px-1"
          >
            &times;
          </button>
        </div>

        {successMsg ? (
          <div className="space-y-4">
            <div className="rounded-xl bg-emerald-50 border border-emerald-200 p-4 text-sm text-emerald-800">
              {successMsg}
            </div>
            <button
              onClick={onClose}
              className="w-full rounded-xl bg-gray-900 py-2.5 text-sm font-semibold text-white"
            >
              Back to Store
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-3">
            <p className="text-xs text-gray-600">
              Enter your email below and we will notify you the moment this item is back in stock.
            </p>

            {error && (
              <div className="rounded-lg bg-red-50 p-2.5 text-xs text-red-700">{error}</div>
            )}

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Email Address *
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={customerEmail}
                onChange={(e) => setCustomerEmail(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-gray-900 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Your Name (optional)
              </label>
              <input
                type="text"
                placeholder="e.g. Aarav"
                value={customerName}
                onChange={(e) => setCustomerName(e.target.value)}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm focus:border-gray-900 focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white hover:bg-gray-800 disabled:opacity-50"
            >
              {submitting ? 'Adding to Wishlist...' : 'Notify Me When Available'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}