import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axiosClient';
import NotifyModal from '../components/storefront/NotifyModal';
import Navbar from '../components/common/Navbar'
import ProductCard from '../components/storefront/ProductCard'

export default function StorefrontPage() {
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [notifyProduct, setNotifyProduct] = useState(null);

  useEffect(() => {
    const loadCatalog = async () => {
      try {
        const { data } = await api.get('/api/products');
        setProducts(data);
      } catch (err) {
        console.error('Failed to load storefront catalog:', err);
      } finally {
        setLoading(false);
      }
    };
    loadCatalog();
  }, []);

  // Build unique category pills from live inventory
  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category || 'General'));
    return ['All', ...Array.from(unique)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategory === 'All' || (product.category || 'General') === selectedCategory;
      const matchesStock = !onlyAvailable || (product.inStock && product.stockQuantity > 0);
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        (product.description || '').toLowerCase().includes(q);
      return matchesCategory && matchesStock && matchesSearch;
    });
  }, [products, selectedCategory, onlyAvailable, search]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Store Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-200">
        <Navbar onSearchChange={setSearch} search={search} showSearch />

        {/* Category & Availability Filter Bar */}
        <div className="max-w-6xl mx-auto px-4 pb-3 flex items-center justify-between gap-3 overflow-x-auto">
          <div className="flex items-center gap-2">
            {categories.map((cat) => (
              <button
                key={cat}
                onClick={() => setSelectedCategory(cat)}
                className={`whitespace-nowrap rounded-full px-3.5 py-1 text-xs font-medium transition ${
                  selectedCategory === cat
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat}
              </button>
            ))}
          </div>

          <label className="flex items-center gap-2 whitespace-nowrap text-xs font-medium text-gray-700 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={onlyAvailable}
              onChange={(e) => setOnlyAvailable(e.target.checked)}
              className="rounded border-gray-300 text-gray-900 focus:ring-gray-900"
            />
            In stock only
          </label>
        </div>
      </header>

      {/* Catalog Grid */}
      <main className="max-w-6xl mx-auto px-4 py-6">
        {loading ? (
          <div className="py-20 text-center text-sm text-gray-500">Loading catalog...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-20 text-center text-sm text-gray-500">
            No products match your current filters.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-5">
            {filteredProducts.map((product) => (
              <ProductCard
                key={product._id}
                onNotifyClick={setNotifyProduct}
                product={product}
              />
            ))}
          </div>
        )}
      </main>

      {/* Back-in-Stock Subscription Modal */}
      <NotifyModal product={notifyProduct} onClose={() => setNotifyProduct(null)} />
    </div>
  );
}