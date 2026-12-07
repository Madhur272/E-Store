import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import api from '../api/axiosClient';
import NotifyModal from '../components/storefront/NotifyModal';
import Navbar from '../components/common/Navbar'
import { getProductImageUrls } from '../utils/productImages';

export default function ProductDetailPage() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [showNotify, setShowNotify] = useState(false);
  const [selectedImageIndex, setSelectedImageIndex] = useState(0);

  useEffect(() => {
    const fetchProduct = async () => {
      try {
        const { data } = await api.get(`/api/products/${id}`);
        setProduct(data);
      } catch (err) {
        setError(err.response?.data?.message || 'Product not found');
      } finally {
        setLoading(false);
      }
    };
    fetchProduct();
  }, [id]);

  if (loading) {
    return <div className="min-h-screen flex items-center justify-center text-sm text-gray-500">Loading product...</div>;
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-3 px-4 text-center">
        <p className="text-sm font-medium text-gray-700">{error || 'Product unavailable'}</p>
        <Link to="/" className="rounded-xl bg-gray-900 px-4 py-2 text-xs font-semibold text-white">
          Return to Storefront
        </Link>
      </div>
    );
  }

  const available = product.inStock && product.stockQuantity > 0;
  const imageUrls = getProductImageUrls(product);
  const selectedImageUrl = imageUrls[Math.min(selectedImageIndex, imageUrls.length - 1)];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />

      <main className="max-w-4xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8 rounded-2xl bg-white p-5 sm:p-8 shadow-sm border border-gray-100">
          <div>
            <div className="aspect-square rounded-xl overflow-hidden bg-gray-100">
              {selectedImageUrl && (
                <img
                  src={selectedImageUrl}
                  alt={product.name}
                  className="h-full w-full object-cover"
                />
              )}
            </div>
            {imageUrls.length > 1 && (
              <div className="mt-3 flex gap-2 overflow-x-auto">
                {imageUrls.map((imageUrl, index) => (
                  <button
                    key={imageUrl}
                    type="button"
                    onClick={() => setSelectedImageIndex(index)}
                    aria-label={`Show product image ${index + 1}`}
                    aria-pressed={selectedImageIndex === index}
                    className={`h-16 w-16 flex-shrink-0 overflow-hidden rounded-lg border-2 ${
                      selectedImageIndex === index ? 'border-gray-900' : 'border-transparent'
                    }`}
                  >
                    <img src={imageUrl} alt="" className="h-full w-full object-cover" />
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="flex flex-col">
            <span className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              {product.category}
            </span>
            <h1 className="mt-1 text-2xl font-extrabold text-gray-900">{product.name}</h1>

            <div className="mt-3 flex items-center gap-3">
              <span className="text-2xl font-bold text-gray-900">
                ₹{product.price.toLocaleString('en-IN')}
              </span>
              <span
                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                  available
                    ? 'bg-emerald-50 text-emerald-700'
                    : 'bg-red-50 text-red-700'
                }`}
              >
                {available ? `In Stock (${product.stockQuantity} available)` : 'Out of Stock'}
              </span>
            </div>

            {product.description && (
              <p className="mt-4 text-sm leading-relaxed text-gray-600">{product.description}</p>
            )}

            <div className="mt-auto pt-6">
              {available ? (
                <div className="space-y-2">
                  <button
                    type="button"
                    onClick={() => alert('Connect your checkout or WhatsApp order link here!')}
                    className="w-full rounded-xl bg-gray-900 py-3.5 text-sm font-semibold text-white hover:bg-gray-800"
                  >
                    Order Now
                  </button>
                  <p className="text-center text-[11px] text-gray-400">
                    Live stock synced directly with seller inventory
                  </p>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setShowNotify(true)}
                  className="w-full rounded-xl border-2 border-gray-900 py-3 text-sm font-semibold text-gray-900 hover:bg-gray-900 hover:text-white transition"
                >
                  Notify Me When Back in Stock
                </button>
              )}
            </div>
          </div>
        </div>
      </main>

      {showNotify && (
        <NotifyModal product={product} onClose={() => setShowNotify(false)} />
      )}
    </div>
  );
}