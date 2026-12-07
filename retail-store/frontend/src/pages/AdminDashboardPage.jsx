import { useEffect, useState, useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axiosClient';
import AddProductModal from '../components/admin/AddProductModal';
import StockItemCard from '../components/admin/StockItemCard'

export default function AdminDashboardPage() {
  const [products, setProducts] = useState([]);
  const [demandMap, setDemandMap] = useState({});
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState('all'); // 'all' | 'out' | 'in'
  const [loading, setLoading] = useState(true);
  const [showAddModal, setShowAddModal] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [toast, setToast] = useState('');
  const navigate = useNavigate();

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 3000);
  };

  const fetchInventory = async () => {
    try {
      const [prodRes, demandRes] = await Promise.all([
        api.get('/api/products'),
        api.get('/api/wishlist/demand'),
      ]);
      setProducts(prodRes.data);

      const counts = {};
      demandRes.data.forEach((entry) => {
        counts[entry._id] = entry.waitingCount;
      });
      setDemandMap(counts);
    } catch (err) {
      console.error('Failed to load admin inventory:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchInventory();
  }, []);

  const handleStockUpdate = async (product, newQty) => {
    if (newQty < 0 || newQty === product.stockQuantity) return;

    const previousQty = product.stockQuantity;
    const waitingCount = demandMap[product._id] || 0;

    // Optimistic UI update
    setProducts((prev) =>
      prev.map((p) =>
        p._id === product._id
          ? { ...p, stockQuantity: newQty, inStock: newQty > 0 }
          : p
      )
    );

    try {
      const { data } = await api.patch(`/api/products/${product._id}/stock`, {
        stockQuantity: newQty,
      });

      setProducts((prev) => prev.map((p) => (p._id === product._id ? data : p)));

      if (previousQty === 0 && newQty > 0 && waitingCount > 0) {
        showToast(`Restocked! Alerting ${waitingCount} waiting customer(s).`);
        setDemandMap((prev) => ({ ...prev, [product._id]: 0 }));
      } else {
        showToast(`${product.sku} stock updated to ${newQty}`);
      }
    } catch (err) {
      // Revert optimistic update on failure
      setProducts((prev) =>
        prev.map((p) =>
          p._id === product._id
            ? { ...p, stockQuantity: previousQty, inStock: previousQty > 0 }
            : p
        )
      );
      showToast('Update failed. Check connection.');
    }
  };

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesFilter =
        filter === 'all' ||
        (filter === 'out' && p.stockQuantity === 0) ||
        (filter === 'in' && p.stockQuantity > 0);
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q || p.name.toLowerCase().includes(q) || p.sku.toLowerCase().includes(q);
      return matchesFilter && matchesSearch;
    });
  }, [products, filter, search]);

  const outOfStockCount = products.filter((p) => p.stockQuantity === 0).length;

  return (
    <div className="min-h-screen bg-gray-50 pb-24">
      {/* Sticky Mobile Top Bar */}
      <header className="sticky top-0 z-30 bg-white border-b border-gray-200 px-4 py-3">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between mb-2.5">
            <div>
              <h1 className="text-lg font-bold text-gray-900">Inventory Manager</h1>
              <p className="text-xs text-gray-500">
                {products.length - outOfStockCount} in stock &bull; {outOfStockCount} out of stock
              </p>
            </div>
            <div className="flex flex-col items-end gap-1.5">
              <button
                onClick={() => setShowAddModal(true)}
                className="rounded-xl bg-gray-900 px-3.5 py-2 text-xs font-semibold text-white active:scale-95"
              >
                + Add Product
              </button>
              <div className="flex items-center gap-2 text-[11px]">
                <Link to="/" className="font-medium text-gray-500 hover:text-gray-900">
                  Store home
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    localStorage.removeItem('adminToken');
                    navigate('/admin/login', { replace: true });
                  }}
                  className="font-medium text-gray-500 hover:text-gray-900"
                >
                  Log out
                </button>
              </div>
            </div>
          </div>

          <input
            type="search"
            placeholder="Search by product name or SKU..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full rounded-xl border border-gray-300 bg-gray-50 px-3.5 py-2 text-sm mb-2"
          />

          <div className="flex gap-2">
            {[
              { id: 'all', label: `All (${products.length})` },
              { id: 'out', label: `Out of Stock (${outOfStockCount})` },
              { id: 'in', label: `In Stock (${products.length - outOfStockCount})` },
            ].map((tab) => (
              <button
                key={tab.id}
                onClick={() => setFilter(tab.id)}
                className={`rounded-full px-3 py-1 text-xs font-medium ${
                  filter === tab.id
                    ? 'bg-gray-900 text-white'
                    : 'bg-gray-100 text-gray-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>
      </header>

      {/* Toast Feedback Banner */}
      {toast && (
        <div className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 rounded-full bg-gray-900 px-4 py-2 text-xs font-medium text-white shadow-lg">
          {toast}
        </div>
      )}

      {/* Product List */}
      <main className="max-w-2xl mx-auto px-4 pt-3 space-y-3">
        {loading ? (
          <p className="text-center text-sm text-gray-500 py-10">Loading inventory...</p>
        ) : filteredProducts.length === 0 ? (
          <p className="text-center text-sm text-gray-500 py-10">No matching products found.</p>
        ) : (
          filteredProducts.map((product) => (
            <StockItemCard
              key={product._id}
              onEdit={setEditingProduct}
              onStockUpdate={handleStockUpdate}
              product={product}
              waitingCount={demandMap[product._id] || 0}
            />
          ))
        )}
      </main>

      {showAddModal && (
        <AddProductModal
          key="add-product"
          onClose={() => setShowAddModal(false)}
          onProductCreated={(newProd) => {
            setProducts((prev) => [newProd, ...prev]);
            showToast(`Added ${newProd.name}`);
          }}
        />
      )}
      {editingProduct && (
        <AddProductModal
          key={editingProduct._id}
          product={editingProduct}
          onClose={() => setEditingProduct(null)}
          onProductUpdated={(updatedProduct) => {
            setProducts((prev) =>
              prev.map((existingProduct) =>
                existingProduct._id === updatedProduct._id
                  ? updatedProduct
                  : existingProduct
              )
            );
            showToast(`Updated ${updatedProduct.name}`);
          }}
        />
      )}
    </div>
  );
}