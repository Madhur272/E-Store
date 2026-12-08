import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { getProductImageUrls } from '../../utils/productImages';
import CartQuantityControl from './CartQuantityControl';

export default function ProductCard({
  product,
  cartQuantity,
  onCartQuantityChange,
  isWishlisted,
  onWishlistClick,
}) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const touchStartX = useRef(null);
  const available = product.inStock && product.stockQuantity > 0;
  const imageUrls = getProductImageUrls(product);
  const selectedImageUrl = imageUrls[Math.min(selectedImageIndex, imageUrls.length - 1)];

  const shiftImage = (offset) => {
    setSelectedImageIndex((currentIndex) =>
      (currentIndex + offset + imageUrls.length) % imageUrls.length
    );
  };

  const handleTouchEnd = (event) => {
    if (touchStartX.current === null) return;

    const distance = event.changedTouches[0].clientX - touchStartX.current;
    touchStartX.current = null;
    if (Math.abs(distance) < 40) return;

    event.preventDefault();
    shiftImage(distance < 0 ? 1 : -1);
  };

  return (
    <div className="group flex h-[370px] flex-col overflow-hidden rounded-2xl border border-white/70 bg-white/80 shadow-sm backdrop-blur-sm transition-all duration-300 hover:-translate-y-1 hover:border-white hover:bg-white/70 hover:shadow-[0_8px_32px_rgba(31,38,135,0.18)] hover:backdrop-blur-xl">
      <div
        className="relative h-44 flex-shrink-0 touch-pan-y bg-gray-100"
        onTouchStart={(event) => {
          touchStartX.current = event.touches[0].clientX;
        }}
        onTouchEnd={handleTouchEnd}
      >
        <Link
          to={`/products/${product._id}`}
          className="absolute inset-0 block"
        >
          {selectedImageUrl && (
            <img
              src={selectedImageUrl}
              alt={product.name}
              loading="lazy"
              className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-105 ${!available ? 'opacity-75' : ''}`}
            />
          )}
          <span
            className={`absolute left-2 top-2 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
              available ? 'bg-emerald-600 text-white' : 'bg-gray-900/85 text-white'
            }`}
          >
            {available ? `${product.stockQuantity} in stock` : 'Out of stock'}
          </span>
        </Link>
        {imageUrls.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => shiftImage(-1)}
              aria-label={`Previous image of ${product.name}`}
              className="absolute left-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-lg text-gray-800 shadow backdrop-blur transition hover:scale-105"
            >
              ‹
            </button>
            <button
              type="button"
              onClick={() => shiftImage(1)}
              aria-label={`Next image of ${product.name}`}
              className="absolute right-2 top-1/2 flex h-8 w-8 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-lg text-gray-800 shadow backdrop-blur transition hover:scale-105"
            >
              ›
            </button>
            <span
              aria-live="polite"
              className="absolute bottom-2 right-2 rounded-full bg-black/60 px-2 py-0.5 text-[10px] font-medium text-white"
            >
              {selectedImageIndex + 1} / {imageUrls.length}
            </span>
          </>
        )}
        {(!available || isWishlisted) && (
          <button
            type="button"
            onClick={() => onWishlistClick(product)}
            aria-label={
              isWishlisted
                ? `Remove ${product.name} from your wishlist`
                : `Add ${product.name} to your wishlist`
            }
            aria-pressed={isWishlisted}
            title={isWishlisted ? 'Remove from wishlist' : 'Add to wishlist'}
            className={`absolute right-2 top-2 flex h-9 w-9 items-center justify-center rounded-full shadow-md backdrop-blur transition hover:scale-110 ${
              isWishlisted ? 'bg-rose-600 text-white' : 'bg-white/90 text-rose-600'
            }`}
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              className="h-5 w-5"
              fill={isWishlisted ? 'currentColor' : 'none'}
              stroke="currentColor"
              strokeWidth="1.8"
            >
              <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z" />
            </svg>
          </button>
        )}
      </div>

      <div className="flex flex-1 flex-col p-4">
        <span className="text-[11px] font-medium text-gray-400 uppercase tracking-wider">
          {product.category}
        </span>

        <Link
          to={`/products/${product._id}`}
          className="mt-0.5 text-sm font-bold text-gray-900 hover:underline line-clamp-1"
        >
          {product.name}
        </Link>

        {product.description && (
          <p className="mt-1 text-xs text-gray-500 line-clamp-2">
            {product.description}
          </p>
        )}

        <div className="mt-auto pt-4 flex items-center justify-between gap-2">
          <span className="text-base font-extrabold text-gray-900">
            ₹{product.price.toLocaleString('en-IN')}
          </span>

          {available ? (
            <CartQuantityControl
              product={product}
              quantity={cartQuantity}
              onQuantityChange={onCartQuantityChange}
            />
          ) : (
            <span className="text-[11px] font-medium text-gray-500">
              {isWishlisted ? 'Wishlisted' : 'Wishlist to get notified'}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}