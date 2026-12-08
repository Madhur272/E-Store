import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosClient';
import AdminPageLayout from '../components/admin/AdminPageLayout';

const formatStatus = (status) =>
  String(status || 'placed')
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (letter) => letter.toUpperCase());

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notificationError, setNotificationError] = useState('');
  const [retryingOrderId, setRetryingOrderId] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/api/orders')
      .then(({ data }) => {
        if (active) setOrders(data.orders || []);
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message || 'Could not load customer orders.'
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

  const retryTelegramNotification = async (orderId) => {
    setNotificationError('');
    setRetryingOrderId(orderId);
    try {
      const { data } = await api.post(`/api/orders/${orderId}/telegram-notification`);
      setOrders((currentOrders) =>
        currentOrders.map((order) => order._id === orderId ? data.order : order)
      );
    } catch (requestError) {
      setNotificationError(
        requestError.response?.data?.message || 'Could not retry the Telegram notification.'
      );
      setOrders((currentOrders) =>
        currentOrders.map((order) =>
          order._id === orderId
            ? { ...order, telegramNotificationStatus: 'failed' }
            : order
        )
      );
    } finally {
      setRetryingOrderId('');
    }
  };

  return (
    <AdminPageLayout>
      <main className="mx-auto max-w-4xl px-4 py-8">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="text-2xl font-extrabold text-gray-900">All orders</h1>
            <p className="mt-1 text-sm text-gray-600">Customer orders placed in the store.</p>
          </div>
          <Link
            to="/admin"
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm font-semibold text-gray-700 hover:bg-gray-50"
          >
            Return to inventory
          </Link>
        </div>

        {notificationError && (
          <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {notificationError}
          </p>
        )}
        {loading ? (
          <p className="py-16 text-center text-sm text-gray-500">Loading orders...</p>
        ) : error ? (
          <p role="alert" className="mt-6 rounded-xl bg-red-50 p-4 text-sm text-red-700">
            {error}
          </p>
        ) : orders.length === 0 ? (
          <p className="mt-6 rounded-2xl bg-white p-8 text-center text-sm text-gray-500 shadow-sm">
            No customer orders have been placed yet.
          </p>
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
                    <p className="mt-2 text-xs text-gray-700">
                      {order.customer?.name || 'Customer'} · {order.customer?.email || 'Account unavailable'}
                      {order.customer?.mobile ? ` · ${order.customer.mobile}` : ''}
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
                      className="flex items-center gap-3 py-3"
                    >
                      {item.imageUrl ? (
                        <img
                          src={item.imageUrl}
                          alt=""
                          className="h-12 w-12 rounded-lg bg-gray-100 object-cover"
                        />
                      ) : (
                        <div className="h-12 w-12 rounded-lg bg-gray-100" />
                      )}
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-gray-900">
                          {item.name}
                        </p>
                        <p className="mt-1 text-xs text-gray-500">
                          SKU {item.sku} · Qty {item.quantity}
                        </p>
                      </div>
                      <span className="text-sm font-medium text-gray-900">
                        ₹{(item.unitPrice * item.quantity).toLocaleString('en-IN')}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="flex flex-wrap justify-between gap-2 border-t border-gray-100 pt-4 text-sm">
                  <span className="text-gray-600">
                    Cash on delivery · Payment pending
                    <span className={`ml-2 font-semibold ${
                      order.telegramNotificationStatus === 'sent' ? 'text-emerald-700' : 'text-amber-700'
                    }`}>
                      · Telegram {order.telegramNotificationStatus || 'pending'}
                    </span>
                  </span>
                  <span className="font-bold text-gray-900">
                    ₹{order.subtotal.toLocaleString('en-IN')}
                  </span>
                </div>
                {order.telegramNotificationStatus !== 'sent' && (
                  <button
                    type="button"
                    onClick={() => retryTelegramNotification(order._id)}
                    disabled={retryingOrderId === order._id}
                    className="mt-3 rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                  >
                    {retryingOrderId === order._id ? 'Sending...' : 'Retry Telegram notification'}
                  </button>
                )}
                <p className="mt-2 text-xs text-gray-500">
                  Deliver to {order.deliveryAddress.name}, {order.deliveryAddress.addressLine1},{' '}
                  {order.deliveryAddress.city}, {order.deliveryAddress.state}{' '}
                  {order.deliveryAddress.postalCode}, {order.deliveryAddress.country} ·{' '}
                  {order.deliveryAddress.mobile}
                </p>
              </article>
            ))}
          </div>
        )}
      </main>
    </AdminPageLayout>
  );
}
