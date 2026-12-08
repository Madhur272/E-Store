import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getProductImageUrls } from '../../utils/productImages';
import { useCustomer } from './CustomerContext';

export default function CartDrawer() {
  const { cart, cartOpen, setCartOpen, updateCart } = useCustomer();
  const [error, setError] = useState('');

  if (!cartOpen) return null;

  const items = cart.filter((item) => item.product);
  const subtotal = items.reduce(
    (total, item) => total + item.product.price * item.quantity,
    0
  );
  const deliveryOfferTarget = 999;
  const deliveryProgress = Math.min((subtotal / deliveryOfferTarget) * 100, 100);
  const amountToOffer = Math.max(deliveryOfferTarget - subtotal, 0);

  const changeQuantity = async (item, quantity) => {
    setError('');
    try {
      await updateCart(item.product._id, quantity);
    } catch (requestError) {
      setError(requestError.response?.data?.message || 'Could not update your cart.');
    }
  };

  return (
    <div className="fixed inset-0 z-[60] bg-black/50" onClick={() => setCartOpen(false)}>
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-title"
        onClick={(event) => event.stopPropagation()}
        className="ml-auto flex h-full w-full flex-col bg-white shadow-xl sm:w-1/2"
      >
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4">
          <h2 id="cart-title" className="text-lg font-bold text-gray-900">Your cart</h2>
          <button
            type="button"
            onClick={() => setCartOpen(false)}
            aria-label="Close cart"
            className="text-2xl leading-none text-gray-500 hover:text-gray-900"
          >
            &times;
          </button>
        </div>

        {error && (
          <p role="alert" className="mx-5 mt-4 rounded-lg bg-red-50 p-2.5 text-sm text-red-700">
            {error}
          </p>
        )}

        {items.length === 0 ? (
          <p className="flex flex-1 items-center justify-center px-5 text-sm text-gray-500">
            Your cart is empty.
          </p>
        ) : (
          <>
            <div className="flex-1 space-y-4 overflow-y-auto p-5">
              {items.map(({ product, quantity }) => (
                <div key={product._id} className="flex gap-3 rounded-xl border-b border-gray-100 pb-4 transition-colors hover:bg-gray-50">
                  <Link
                    to={`/products/${product._id}`}
                    onClick={() => setCartOpen(false)}
                    className="h-20 w-20 flex-shrink-0 overflow-hidden rounded-xl bg-gray-100"
                  >
                    <img
                      src={getProductImageUrls(product)[0]}
                      alt={product.name}
                      className="h-full w-full object-cover"
                    />
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      to={`/products/${product._id}`}
                      onClick={() => setCartOpen(false)}
                      className="line-clamp-1 text-sm font-semibold text-gray-900 hover:underline"
                    >
                      {product.name}
                    </Link>
                    <p className="mt-1 text-xs text-gray-500">
                      ₹{product.price.toLocaleString('en-IN')} each
                    </p>
                    <div className="mt-2 flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => changeQuantity({ product }, quantity - 1)}
                        aria-label={`Decrease ${product.name} quantity`}
                        className="h-7 w-7 rounded-lg border border-gray-300 text-gray-700"
                      >
                        −
                      </button>
                      <span className="min-w-5 text-center text-sm font-semibold">
                        {quantity}
                      </span>
                      <button
                        type="button"
                        onClick={() => changeQuantity({ product }, quantity + 1)}
                        disabled={quantity >= product.stockQuantity}
                        aria-label={`Increase ${product.name} quantity`}
                        className="h-7 w-7 rounded-lg border border-gray-300 text-gray-700 disabled:opacity-40"
                      >
                        +
                      </button>
                      <button
                        type="button"
                        onClick={() => changeQuantity({ product }, 0)}
                        className="ml-auto text-xs font-medium text-gray-500 hover:text-red-600"
                      >
                        Remove
                      </button>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-gray-900">
                    ₹{(product.price * quantity).toLocaleString('en-IN')}
                  </span>
                </div>
              ))}
            </div>
            <div className="border-t border-gray-200 p-5">
              <div className="mb-5">
                <div className="mb-2 flex items-center justify-between gap-3 text-xs">
                  <span className="font-semibold text-gray-800">
                    {amountToOffer === 0
                      ? '₹999 free-delivery offer reached'
                      : `₹${amountToOffer.toLocaleString('en-IN')} to reach the ₹999 offer`}
                  </span>
                  <span className="whitespace-nowrap text-gray-500">
                    ₹{Math.min(subtotal, deliveryOfferTarget).toLocaleString('en-IN')} / ₹999
                  </span>
                </div>
                <div
                  role="progressbar"
                  aria-label="Progress toward the ₹999 free-delivery offer"
                  aria-valuemin={0}
                  aria-valuemax={deliveryOfferTarget}
                  aria-valuenow={Math.min(Math.floor(subtotal), deliveryOfferTarget)}
                  className="h-2 overflow-hidden rounded-full bg-gray-100"
                >
                  <div
                    className="h-full rounded-full bg-emerald-500 transition-all duration-300"
                    style={{ width: `${deliveryProgress}%` }}
                  />
                </div>
                <p className="mt-1.5 text-[11px] text-gray-500">
                  Delivery is currently free on all orders.
                </p>
              </div>
              <div className="flex justify-between text-sm font-bold text-gray-900">
                <span>Subtotal</span>
                <span>₹{subtotal.toLocaleString('en-IN')}</span>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Your cart is saved to your verified customer profile.
              </p>
              <Link
                to="/checkout"
                onClick={() => setCartOpen(false)}
                className="mt-4 block rounded-xl bg-gray-900 py-3 text-center text-sm font-semibold text-white hover:bg-gray-700"
              >
                Continue to checkout
              </Link>
            </div>
          </>
        )}
      </aside>
    </div>
  );
}
