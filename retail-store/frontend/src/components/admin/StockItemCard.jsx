import { useState } from 'react';
import { getProductImageUrls } from '../../utils/productImages';

export default function StockItemCard({
  product,
  waitingCount = 0,
  onStockUpdate,
  onEdit,
  onDelete,
}) {
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);
  const imageUrls = getProductImageUrls(product);
  const selectedImageUrl = imageUrls[Math.min(selectedImageIndex, imageUrls.length - 1)];

  return (
    <div className="flex items-center gap-3 rounded-2xl border border-gray-100 bg-white p-3 shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:border-gray-300 hover:shadow-md">
      <div className="w-20 flex-shrink-0">
        {selectedImageUrl && (
          <img
            src={selectedImageUrl}
            alt={product.name}
            className="h-20 w-20 rounded-xl object-cover bg-gray-100"
          />
        )}
        {imageUrls.length > 1 && (
          <div className="mt-1 flex gap-1 overflow-x-auto">
            {imageUrls.map((imageUrl, index) => (
              <button
                key={imageUrl}
                type="button"
                onClick={() => setSelectedImageIndex(index)}
                aria-label={`Show product image ${index + 1}`}
                aria-pressed={selectedImageIndex === index}
                className={`h-5 w-5 flex-shrink-0 overflow-hidden rounded border ${
                  selectedImageIndex === index ? 'border-gray-900' : 'border-transparent'
                }`}
              >
                <img src={imageUrl} alt="" className="h-full w-full object-cover" />
              </button>
            ))}
          </div>
        )}
      </div>

      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1.5">
          <div className="flex items-center gap-1.5 min-w-0">
            <span className="text-[11px] font-mono text-gray-500">
              {product.sku}
            </span>
            {waitingCount > 0 && (
              <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-800 whitespace-nowrap">
                {waitingCount} waiting
              </span>
            )}
          </div>

          <div className="flex items-center gap-2">
            {onEdit && (
              <button
                type="button"
                onClick={() => onEdit(product)}
                aria-label={`Edit ${product.name}`}
                className="text-xs font-medium text-gray-500 hover:text-gray-900 px-1"
              >
                Edit
              </button>
            )}
            {onDelete && (
              <button
                type="button"
                onClick={() => onDelete(product)}
                aria-label={`Delete ${product.name}`}
                className="text-xs text-gray-400 hover:text-red-600 px-1"
              >
                Delete
              </button>
            )}
          </div>
        </div>

        <h3 className="truncate text-sm font-semibold text-gray-900">
          {onEdit ? (
            <button type="button" onClick={() => onEdit(product)} className="text-left">
              {product.name}
            </button>
          ) : product.name}
        </h3>
        <p className="text-xs font-medium text-gray-600">
          ₹{product.price.toLocaleString('en-IN')}
        </p>

        {/* Quick Stock Controls */}
        <div className="mt-2 flex items-center gap-2">
          <button
            type="button"
            onClick={() => onStockUpdate(product, product.stockQuantity - 1)}
            disabled={product.stockQuantity === 0}
            className="h-8 w-8 rounded-lg border border-gray-300 font-bold text-gray-700 disabled:opacity-30 active:bg-gray-100"
          >
            -
          </button>

          <span
            className={`min-w-[3.4rem] text-center text-xs font-bold px-2 py-1 rounded-lg ${
              product.stockQuantity > 0
                ? 'bg-emerald-50 text-emerald-700'
                : 'bg-red-50 text-red-700'
            }`}
          >
            {product.stockQuantity} left
          </span>

          <button
            type="button"
            onClick={() => onStockUpdate(product, product.stockQuantity + 1)}
            className="h-8 w-8 rounded-lg bg-gray-900 font-bold text-white active:scale-95"
          >
            +
          </button>

          {product.stockQuantity > 0 && (
            <button
              type="button"
              onClick={() => onStockUpdate(product, 0)}
              className="ml-auto rounded-lg border border-red-200 px-2 py-1 text-[11px] font-medium text-red-600 active:bg-red-50"
            >
              Sold Out
            </button>
          )}
        </div>
      </div>
    </div>
  );
}