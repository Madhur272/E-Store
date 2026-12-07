import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import CustomerPageLayout from '../components/customer/CustomerPageLayout';
import { useCustomer } from '../components/customer/CustomerContext';
import { getProductImageUrls } from '../utils/productImages';

const fieldClass =
  'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm focus:border-gray-900 focus:outline-none';

export default function CustomerCheckoutPage() {
  const navigate = useNavigate();
  const { profile, cart, authLoading, openSignIn, placeOrder } = useCustomer();
  const [deliveryAddress, setDeliveryAddress] = useState({
    name: '',
    mobile: '',
    addressLine1: '',
    addressLine2: '',
    city: '',
    state: '',
    postalCode: '',
    country: '',
  });
  const [error, setError] = useState('');
  const [placingOrder, setPlacingOrder] = useState(false);

  useEffect(() => {
    if (!profile) return;
    setDeliveryAddress({
      name: profile.name || '',
      mobile: profile.mobile || '',
      addressLine1: profile.address?.addressLine1 || '',
      addressLine2: profile.address?.addressLine2 || '',
      city: profile.address?.city || '',
      state: profile.address?.state || '',
      postalCode: profile.address?.postalCode || '',
      country: profile.address?.country || '',
    });
  }, [profile]);

  const subtotal = cart.reduce(
    (total, { product, quantity }) => total + (product?.price || 0) * quantity,
    0
  );

  const handleAddressChange = (event) => {
    const { name, value } = event.target;
    setDeliveryAddress((currentAddress) => ({ ...currentAddress, [name]: value }));
  };

  const submitOrder = async (event) => {
    event.preventDefault();
    setPlacingOrder(true);
    setError('');
    try {
      await placeOrder(deliveryAddress);
      navigate('/orders');
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || 'Could not place your order.'
      );
    } finally {
      setPlacingOrder(false);
    }
  };

  return (
    <CustomerPageLayout>
      <main className="mx-auto max-w-5xl px-4 py-8">
        <h1 className="text-2xl font-extrabold text-gray-900">Checkout</h1>
        <p className="mt-1 text-sm text-gray-600">
          Review your items and confirm a delivery address.
        </p>

        {authLoading ? (
          <p className="py-16 text-center text-sm text-gray-500">Loading checkout...</p>
        ) : !profile ? (
          <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="text-sm text-gray-600">Sign in to continue to checkout.</p>
            <button
              type="button"
              onClick={openSignIn}
              className="mt-4 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign in
            </button>
          </div>
        ) : cart.length === 0 ? (
          <div className="mt-6 rounded-2xl bg-white p-8 text-center shadow-sm">
            <p className="text-sm text-gray-600">Your cart is empty.</p>
            <Link
              to="/"
              className="mt-4 inline-flex rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Browse products
            </Link>
          </div>
        ) : (
          <form onSubmit={submitOrder} className="mt-6 grid gap-6 lg:grid-cols-[1fr_360px]">
            <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-base font-bold text-gray-900">Delivery details</h2>
              <p className="mt-1 text-xs text-gray-500">
                These details start from your profile and can be changed for this order.
              </p>

              {error && (
                <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {error}
                </p>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-medium text-gray-700">
                  Recipient name *
                  <input
                    name="name"
                    required
                    autoComplete="name"
                    value={deliveryAddress.name}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  Mobile number *
                  <input
                    type="tel"
                    name="mobile"
                    required
                    autoComplete="tel"
                    value={deliveryAddress.mobile}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700 sm:col-span-2">
                  Address line 1 *
                  <input
                    name="addressLine1"
                    required
                    autoComplete="address-line1"
                    value={deliveryAddress.addressLine1}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700 sm:col-span-2">
                  Address line 2
                  <input
                    name="addressLine2"
                    autoComplete="address-line2"
                    value={deliveryAddress.addressLine2}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  City *
                  <input
                    name="city"
                    required
                    autoComplete="address-level2"
                    value={deliveryAddress.city}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  State / region *
                  <input
                    name="state"
                    required
                    autoComplete="address-level1"
                    value={deliveryAddress.state}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  Postal code *
                  <input
                    name="postalCode"
                    required
                    autoComplete="postal-code"
                    value={deliveryAddress.postalCode}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  Country *
                  <input
                    name="country"
                    required
                    autoComplete="country-name"
                    value={deliveryAddress.country}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
              </div>
            </section>

            <aside className="h-fit rounded-2xl bg-white p-5 shadow-sm sm:p-6">
              <h2 className="text-base font-bold text-gray-900">Your order</h2>
              <div className="mt-4 max-h-72 space-y-4 overflow-y-auto">
                {cart.filter(({ product }) => product).map(({ product, quantity }) => (
                  <div key={product._id} className="flex items-center gap-3">
                    <img
                      src={getProductImageUrls(product)[0]}
                      alt=""
                      className="h-14 w-14 rounded-lg bg-gray-100 object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="line-clamp-1 text-sm font-semibold text-gray-900">
                        {product.name}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">Qty {quantity}</p>
                    </div>
                    <span className="text-sm font-medium text-gray-900">
                      ₹{(product.price * quantity).toLocaleString('en-IN')}
                    </span>
                  </div>
                ))}
              </div>
              <div className="mt-5 border-t border-gray-100 pt-4">
                <div className="flex justify-between text-sm font-bold text-gray-900">
                  <span>Subtotal</span>
                  <span>₹{subtotal.toLocaleString('en-IN')}</span>
                </div>
                <p className="mt-3 rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
                  Payment method: Cash on delivery. Payment is due when your order arrives.
                </p>
                <button
                  type="submit"
                  disabled={placingOrder}
                  className="mt-4 w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {placingOrder ? 'Placing order...' : 'Place COD order'}
                </button>
              </div>
            </aside>
          </form>
        )}
      </main>
    </CustomerPageLayout>
  );
}
