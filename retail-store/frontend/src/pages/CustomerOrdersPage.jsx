import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosClient';
import CustomerPageLayout from '../components/customer/CustomerPageLayout';
import { useCustomer } from '../components/customer/CustomerContext';

const formatStatus = (status) =>
  String(status || 'placed')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function CustomerOrdersPage() {
  const { profile, authLoading, openSignIn } = useCustomer();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    if (!profile) {
      setLoading(false);
      setOrders([]);
      return () => {
        active = false;
      };
    }

    setLoading(true);
    setError('');
    api.get('/api/customers/me/orders')
      .then(({ data }) => {
        if (active) setOrders(data.orders || []);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message || 'Could not load your order history.'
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

  return (
    <CustomerPageLayout>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <h1 className="text-2xl font-extrabold text-gray-900">Order history</h1>
        <p className="mt-1 text-sm text-gray-600">Review your recent orders and their status.</p>

        {authLoading || loading ? (
          <p className="py-16 text-center text-sm text-gray-500">Loading orders...</p>
        ) : !profile ? (
          <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="text-sm text-gray-600">Sign in to view your order history.</p>
            <button
              type="button"
              onClick={openSignIn}
              className="mt-4 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign in
            </button>
          </div>
        ) : error ? (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        ) : orders.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-white p-10 text-center shadow-sm">
            <p className="text-sm text-gray-600">You have not placed any orders yet.</p>
            <Link
              to="/"
              className="mt-4 inline-flex rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Browse products
            </Link>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            {orders.map((order) => (
              <article key={order._id} className="rounded-2xl bg-white p-5 shadow-sm">
                <div className="flex flex-wrap items-start justify-between gap-3 border-b border-gray-100 pb-4">
                  <div>
                    <h2 className="text-sm font-bold text-gray-900">
                      Order #{order._id.slice(-8).toUpperCase()}
                    </h2>
                    <p className="mt-1 text-xs text-gray-500">
                      {new Date(order.createdAt).toLocaleString()}
                    </p>
                  </div>
                  <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                    {formatStatus(order.status)}
                  </span>
                </div>

                <div className="divide-y divide-gray-100">
                  {order.items.map((item, index) => (
                    <div
                      key={`${item.productId}-${index}`}
                      className="flex items-center gap-3 py-4"
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt=""
                          className="h-14 w-14 rounded-lg bg-gray-100 object-cover"
                        />
                      ) : (
                        <div className="h-14 w-14 rounded-lg bg-gray-100" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-sm font-semibold text-gray-900">
                          {item.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          Qty {item.quantity} · ₹{item.unitPrice.toLocaleString('en-IN')} each
                        </p>
                      </div>
                      <span className="text-sm font-semibold text-gray-900">
                        ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap justify-between gap-2 border-t border-gray-100 pt-4 text-sm">
                  <p className="text-gray-600">Cash on delivery · Payment due on delivery</p>
                  <p className="font-bold text-gray-900">
                    Total: ₹{order.subtotal.toLocaleString('en-IN')}
                  </p>
                </div>
                <p className="mt-2 text-xs text-gray-500">
                  Delivering to {order.deliveryAddress.name}, {order.deliveryAddress.addressLine1},{' '}
                  {order.deliveryAddress.city}, {order.deliveryAddress.state}{' '}
                  {order.deliveryAddress.postalCode}, {order.deliveryAddress.country}
                </p>
              </article>
            ))}
          </div>
        )}
      </main>
    </CustomerPageLayout>
  );
}
