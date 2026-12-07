import { useState } from 'react';
import { Link } from 'react-router-dom';
import { getProductImageUrls } from '../../utils/productImages';

export default function ProductCard({ product, onNotifyClick }) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const available = product.inStock && product.stockQuantity > 0;
  const imageUrls = getProductImageUrls(product);
  const selectedImageUrl = imageUrls[Math.min(selectedImageIndex, imageUrls.length - 1)];

  return (
    <div className="flex flex-col rounded-2xl bg-white border border-gray-100 shadow-sm overflow-hidden transition hover:shadow-md">
      <Link
        to={`/products/${product._id}`}
        className="relative block aspect-square bg-gray-100"
      >
        {selectedImageUrl && (
          <img
            src={selectedImageUrl}
            alt={product.name}
            loading="lazy"
            className={`h-full w-full object-cover ${!available ? 'opacity-75' : ''}`}
          />
        )}
        <span
          className={`absolute top-2.5 left-2.5 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
            available
              ? 'bg-emerald-600 text-white'
              : 'bg-gray-900/85 text-white'
          }`}
        >
          {available ? `${product.stockQuantity} in stock` : 'Out of stock'}
        </span>
      </Link>

      {imageUrls.length > 1 && (
        <div className="flex gap-1.5 overflow-x-auto px-3 pt-2">
          {imageUrls.map((imageUrl, index) => (
            <button
              key={imageUrl}
              type="button"
              onClick={() => setSelectedImageIndex(index)}
              aria-label={`Show product image ${index + 1}`}
              aria-pressed={selectedImageIndex === index}
              className={`h-10 w-10 flex-shrink-0 overflow-hidden rounded-md border-2 ${
                selectedImageIndex === index ? 'border-gray-900' : 'border-transparent'
              }`}
            >
              <img src={imageUrl} alt="" className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}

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
            <Link
              to={`/products/${product._id}`}
              className="rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white hover:bg-gray-800"
            >
              View Item
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => onNotifyClick(product)}
              className="rounded-xl border border-gray-900 px-3 py-1.5 text-xs font-semibold text-gray-900 hover:bg-gray-900 hover:text-white transition"
            >
              Notify Me
            </button>
          )}
        </div>
      </div>
    </div>
  );
}