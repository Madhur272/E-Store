import { useEffect, useState, useMemo } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../api/axiosClient';
import Navbar from '../components/common/Navbar'
import ProductCard from '../components/storefront/ProductCard'
import StorefrontFooter from '../components/storefront/StorefrontFooter';
import { useCustomer } from '../components/customer/CustomerContext';

const mobileGridClasses = {
  1: 'grid-cols-1',
  2: 'grid-cols-2',
  3: 'grid-cols-3',
};

const desktopGridClasses = {
  4: 'lg:grid-cols-4',
  6: 'lg:grid-cols-6',
  8: 'lg:grid-cols-8',
};

export default function StorefrontPage() {
  const location = useLocation();
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState(
    () => new URLSearchParams(location.search).get('search') || ''
  );
  const [selectedCategories, setSelectedCategories] = useState(null);
  const [mobileColumns, setMobileColumns] = useState(2);
  const [desktopColumns, setDesktopColumns] = useState(4);
  const [onlyAvailable, setOnlyAvailable] = useState(false);
  const [actionMessage, setActionMessage] = useState('');
  const {
    profile,
    cart,
    wishlistProductIds,
    requireCustomer,
    openSignIn,
    signOut,
    setCartOpen,
    updateCart,
    addToWishlist,
    removeFromWishlist,
  } = useCustomer();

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

  const categories = useMemo(() => {
    const unique = new Set(products.map((p) => p.category || 'General'));
    return Array.from(unique);
  }, [products]);

  const cartQuantities = useMemo(
    () => new Map(cart.map(({ product, quantity }) => [product?._id, quantity])),
    [cart]
  );
  const wishlistedProducts = useMemo(
    () => new Set(wishlistProductIds),
    [wishlistProductIds]
  );

  const handleOpenCart = () => requireCustomer(() => setCartOpen(true));
  const handleCartQuantityChange = (product, quantity) =>
    requireCustomer(async () => {
      try {
        await updateCart(product._id, quantity);
        setActionMessage('Cart updated.');
      } catch (requestError) {
        setActionMessage(
          requestError.response?.data?.message || 'Could not update your cart.'
        );
      }
    });
  const handleWishlist = (product) => {
    const isWishlisted = wishlistedProducts.has(product._id);
    requireCustomer(async () => {
      try {
        if (isWishlisted) {
          await removeFromWishlist(product._id);
          setActionMessage('Removed from your wishlist.');
        } else {
          const message = await addToWishlist(product._id);
          setActionMessage(message);
        }
      } catch (requestError) {
        setActionMessage(
          requestError.response?.data?.message || 'Could not update your wishlist.'
        );
      }
    });
  };

  const filteredProducts = useMemo(() => {
    return products.filter((product) => {
      const matchesCategory =
        selectedCategories === null ||
        selectedCategories.includes(product.category || 'General');
      const matchesStock = !onlyAvailable || (product.inStock && product.stockQuantity > 0);
      const q = search.trim().toLowerCase();
      const matchesSearch =
        !q ||
        product.name.toLowerCase().includes(q) ||
        (product.description || '').toLowerCase().includes(q);
      return matchesCategory && matchesStock && matchesSearch;
    });
  }, [products, selectedCategories, onlyAvailable, search]);

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top Store Header */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur border-b border-gray-200">
        <Navbar
          categories={categories}
          cartCount={cart.reduce((total, item) => total + item.quantity, 0)}
          customer={profile}
          desktopColumns={desktopColumns}
          mobileColumns={mobileColumns}
          onCategoryChange={setSelectedCategories}
          onCartOpen={handleOpenCart}
          onDesktopColumnsChange={setDesktopColumns}
          onMobileColumnsChange={setMobileColumns}
          onOnlyAvailableChange={setOnlyAvailable}
          onSearchChange={setSearch}
          onSearchSubmit={setSearch}
          onSignIn={openSignIn}
          onSignOut={signOut}
          onlyAvailable={onlyAvailable}
          search={search}
          selectedCategories={selectedCategories}
          showSearch
        />
      </header>

      {/* Catalog Grid */}
      <main className="min-h-[100svh] max-w-6xl mx-auto px-4 py-6 sm:min-h-0">
        {loading ? (
          <div className="py-20 text-center text-sm text-gray-500">Loading catalog...</div>
        ) : filteredProducts.length === 0 ? (
          <div className="py-20 text-center text-sm text-gray-500">
            No products match your current filters.
          </div>
        ) : (
          <div
            className={`grid ${mobileGridClasses[mobileColumns]} ${desktopGridClasses[desktopColumns]} gap-5`}
          >
            {filteredProducts.map((product) => (
              <ProductCard
                key={product._id}
                cartQuantity={cartQuantities.get(product._id) || 0}
                isWishlisted={wishlistedProducts.has(product._id)}
                onCartQuantityChange={handleCartQuantityChange}
                onWishlistClick={handleWishlist}
                product={product}
              />
            ))}
          </div>
        )}
      </main>

      <StorefrontFooter />

      {actionMessage && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-50 flex -translate-x-1/2 items-center gap-3 rounded-full bg-gray-900 px-4 py-2 text-xs font-medium text-white shadow-lg"
        >
          {actionMessage}
          <button
            type="button"
            onClick={() => setActionMessage('')}
            aria-label="Dismiss notification"
            className="text-sm"
          >
            &times;
          </button>
        </div>
      )}
    </div>
  );
}