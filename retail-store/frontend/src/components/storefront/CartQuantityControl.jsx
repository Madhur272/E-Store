function CartIcon() {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-4 w-4 fill-none stroke-current"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="M3 4h2l2.2 11.1a2 2 0 0 0 2 1.6h8.9a2 2 0 0 0 1.9-1.5L22 8H6" />
      <circle cx="10" cy="20" r="1" />
      <circle cx="18" cy="20" r="1" />
    </svg>
  );
}

export default function CartQuantityControl({
  product,
  quantity = 0,
  onQuantityChange,
}) {
  if (quantity === 0) {
    return (
      <button
        type="button"
        onClick={() => onQuantityChange(product, 1)}
        aria-label={`Add ${product.name} to cart`}
        className="flex items-center justify-center gap-1.5 rounded-lg bg-gray-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-gray-700"
      >
        <CartIcon />
        Add
      </button>
    );
  }

  return (
    <div
      aria-label={`${product.name} quantity in cart`}
      className="flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-2 py-1"
    >
      <button
        type="button"
        onClick={() => onQuantityChange(product, quantity - 1)}
        aria-label={`Decrease ${product.name} quantity`}
        className="h-5 w-3 text-sm font-bold text-gray-700 hover:text-gray-900"
      >
        −
      </button>
      <span className="min-w-4 text-center text-xs font-semibold">{quantity}</span>
      <button
        type="button"
        onClick={() => onQuantityChange(product, quantity + 1)}
        aria-label={`Increase ${product.name} quantity`}
        disabled={quantity >= product.stockQuantity}
        className="h-5 w-3 text-sm font-bold text-gray-700 hover:text-gray-900 disabled:opacity-40"
      >
        +
      </button>
    </div>
  );
}
