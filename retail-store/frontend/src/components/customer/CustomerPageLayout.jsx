import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../common/Navbar';
import StorefrontFooter from '../storefront/StorefrontFooter';
import { useCustomer } from './CustomerContext';

export default function CustomerPageLayout({ children }) {
  const navigate = useNavigate();
  const [search, setSearch] = useState('');
  const {
    profile,
    cart,
    openSignIn,
    requireCustomer,
    signOut,
    setCartOpen,
  } = useCustomer();

  const handleOpenCart = () => requireCustomer(() => setCartOpen(true));
  const handleSearchSubmit = (value) => {
    const query = value.trim();
    navigate({
      pathname: '/',
      search: query ? `?search=${encodeURIComponent(query)}` : '',
    });
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <header className="sticky top-0 z-30 border-b border-gray-200 bg-white/95 backdrop-blur">
        <Navbar
          cartCount={cart.reduce((total, item) => total + item.quantity, 0)}
          customer={profile}
          onCartOpen={handleOpenCart}
          onSearchChange={setSearch}
          onSearchSubmit={handleSearchSubmit}
          onSignIn={openSignIn}
          onSignOut={signOut}
          search={search}
          showSearch
        />
      </header>
      {children}
      <StorefrontFooter />
    </div>
  );
}
