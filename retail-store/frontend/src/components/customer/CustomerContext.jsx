import { createContext, useContext, useEffect, useRef, useState } from 'react';
import api from '../../api/axiosClient';

const CustomerContext = createContext(null);

export function useCustomer() {
  const context = useContext(CustomerContext);
  if (!context) {
    throw new Error('useCustomer must be used within CustomerProvider');
  }
  return context;
}

export function CustomerProvider({ children }) {
  const [profile, setProfile] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlistProductIds, setWishlistProductIds] = useState([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [authStep, setAuthStep] = useState('email');
  const [authEmail, setAuthEmail] = useState('');
  const [authName, setAuthName] = useState('');
  const [authOtp, setAuthOtp] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authNewPassword, setAuthNewPassword] = useState('');
  const [authPasswordConfirm, setAuthPasswordConfirm] = useState('');
  const [authError, setAuthError] = useState('');
  const [authMessage, setAuthMessage] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const pendingAction = useRef(null);

  const applyCustomerData = (data) => {
    setProfile(data.profile);
    setCart(data.cart || []);
    setWishlistProductIds(data.wishlistProductIds || []);
  };

  useEffect(() => {
    let active = true;
    const token = localStorage.getItem('customerToken');

    if (!token) {
      setAuthLoading(false);
      return () => {
        active = false;
      };
    }

    api.get('/api/customers/me')
      .then(({ data }) => {
        if (active) applyCustomerData(data);
      })
      .catch((error) => {
        if (!active) return;
        if (error.response?.status === 401) {
          localStorage.removeItem('customerToken');
        } else {
          console.error('Failed to load customer profile:', error);
        }
      })
      .finally(() => {
        if (active) setAuthLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (authLoading || !pendingAction.current) return;

    if (!profile) {
      setAuthModalOpen(true);
      return;
    }

    const action = pendingAction.current;
    pendingAction.current = null;
    Promise.resolve(action()).catch((error) => {
      console.error('Failed to complete customer action:', error);
    });
  }, [authLoading, profile]);

  const openSignIn = () => {
    if (profile) return;
    setAuthError('');
    setAuthMessage('');
    setAuthEmail('');
    setAuthName('');
    setAuthOtp('');
    setAuthPassword('');
    setAuthNewPassword('');
    setAuthPasswordConfirm('');
    setAuthStep('email');
    setAuthModalOpen(true);
  };

  const requireCustomer = (action) => {
    if (profile) {
      return action?.();
    }

    if (action) pendingAction.current = action;
    if (!authLoading) openSignIn();
  };

  const closeAuthModal = () => {
    pendingAction.current = null;
    setAuthModalOpen(false);
    setAuthError('');
    setAuthMessage('');
    setAuthPassword('');
    setAuthNewPassword('');
    setAuthPasswordConfirm('');
  };

  const signOut = () => {
    localStorage.removeItem('customerToken');
    pendingAction.current = null;
    setProfile(null);
    setCart([]);
    setWishlistProductIds([]);
    setCartOpen(false);
    setAuthModalOpen(false);
  };

  const updateCart = async (productId, quantity) => {
    const { data } = await api.put(`/api/customers/me/cart/${productId}`, { quantity });
    setCart(data.cart);
    return data.cart;
  };

  const addToWishlist = async (productId) => {
    const { data } = await api.post('/api/wishlist/subscribe', { productId });
    setWishlistProductIds((currentIds) =>
      currentIds.includes(productId) ? currentIds : [...currentIds, productId]
    );
    return data.message;
  };

  const removeFromWishlist = async (productId) => {
    await api.delete(`/api/wishlist/mine/${productId}`);
    setWishlistProductIds((currentIds) =>
      currentIds.filter((currentId) => currentId !== productId)
    );
  };

  const updateProfile = async (formData) => {
    const { data } = await api.patch('/api/customers/me', formData);
    setProfile(data.profile);
    return data.profile;
  };

  const placeOrder = async (deliveryAddress) => {
    const { data } = await api.post('/api/customers/me/orders', { deliveryAddress });
    setCart([]);
    return data.order;
  };

  const completeSignIn = async (token) => {
    localStorage.setItem('customerToken', token);
    const customerData = await api.get('/api/customers/me');
    applyCustomerData(customerData.data);
    setAuthModalOpen(false);
    setAuthStep('email');
    setAuthOtp('');
    setAuthPassword('');
    setAuthMessage('');

    const action = pendingAction.current;
    pendingAction.current = null;
    if (action) await action();
  };

  const requestOtp = async (event) => {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    setAuthMessage('');

    try {
      const { data } = await api.post('/api/customers/auth/request-otp', {
        email: authEmail.trim(),
        name: authName.trim(),
      });
      setAuthEmail(authEmail.trim().toLowerCase());
      setAuthStep('otp');
      setAuthMessage(data.message);
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Could not send a verification code.');
    } finally {
      setAuthBusy(false);
    }
  };

  const verifyOtp = async (event) => {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');

    try {
      const { data } = await api.post('/api/customers/auth/verify-otp', {
        email: authEmail.trim(),
        otp: authOtp.trim(),
      });
      await completeSignIn(data.token);
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Could not verify the code.');
      if (!profile) localStorage.removeItem('customerToken');
    } finally {
      setAuthBusy(false);
    }
  };

  const passwordLogin = async (event) => {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');

    try {
      const { data } = await api.post('/api/customers/auth/password-login', {
        email: authEmail.trim(),
        password: authPassword,
      });
      await completeSignIn(data.token);
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Could not sign in with that password.');
      if (!profile) localStorage.removeItem('customerToken');
    } finally {
      setAuthBusy(false);
    }
  };

  const requestPasswordResetOtp = async (event) => {
    event.preventDefault();
    setAuthBusy(true);
    setAuthError('');
    setAuthMessage('');

    try {
      const { data } = await api.post('/api/customers/auth/request-password-reset', {
        email: authEmail.trim(),
      });
      setAuthEmail(authEmail.trim().toLowerCase());
      setAuthStep('forgot-reset');
      setAuthMessage(data.message);
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Could not request a reset code.');
    } finally {
      setAuthBusy(false);
    }
  };

  const resetPassword = async (event) => {
    event.preventDefault();
    if (authNewPassword !== authPasswordConfirm) {
      setAuthError('The passwords do not match.');
      return;
    }
    setAuthBusy(true);
    setAuthError('');

    try {
      const { data } = await api.post('/api/customers/auth/reset-password', {
        email: authEmail.trim(),
        otp: authOtp.trim(),
        password: authNewPassword,
      });
      setAuthStep('password');
      setAuthOtp('');
      setAuthPassword('');
      setAuthNewPassword('');
      setAuthPasswordConfirm('');
      setAuthMessage(data.message);
    } catch (error) {
      setAuthError(error.response?.data?.message || 'Could not reset the password.');
    } finally {
      setAuthBusy(false);
    }
  };

  const value = {
    profile,
    cart,
    wishlistProductIds,
    authLoading,
    cartOpen,
    setCartOpen,
    openSignIn,
    requireCustomer,
    signOut,
    updateCart,
    addToWishlist,
    removeFromWishlist,
    updateProfile,
    placeOrder,
  };

  return (
    <CustomerContext.Provider value={value}>
      {children}
      {authModalOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/60 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="customer-auth-title"
            className="max-h-[90vh] w-full max-w-sm overflow-y-auto rounded-2xl bg-white p-6 shadow-xl"
          >
            <div className="mb-4 flex items-start justify-between gap-3">
              <div>
                <h2 id="customer-auth-title" className="text-lg font-bold text-gray-900">
                  Sign in or create your profile
                </h2>
                <p className="mt-1 text-xs text-gray-500">
                  Verify your email to save your cart and wishlist.
                </p>
              </div>
              <button
                type="button"
                onClick={closeAuthModal}
                aria-label="Close sign in"
                className="text-xl font-bold text-gray-500"
              >
                &times;
              </button>
            </div>

            {authError && (
              <p role="alert" className="mb-3 rounded-lg bg-red-50 p-2.5 text-sm text-red-700">
                {authError}
              </p>
            )}
            {authMessage && (
              <p className="mb-3 rounded-lg bg-emerald-50 p-2.5 text-sm text-emerald-800">
                {authMessage}
              </p>
            )}

            {authStep === 'email' && (
              <form onSubmit={requestOtp} className="space-y-3">
                <label className="block text-xs font-medium text-gray-700">
                  Email address
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Name (optional)
                  <input
                    type="text"
                    autoComplete="name"
                    value={authName}
                    onChange={(event) => setAuthName(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {authBusy ? 'Sending code...' : 'Email me a verification code'}
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    setAuthStep('password');
                    setAuthError('');
                    setAuthMessage('');
                  }}
                  className="w-full py-2 text-xs font-medium text-gray-600"
                >
                  Sign in with a password
                </button>
              </form>
            )}

            {authStep === 'otp' && (
              <form onSubmit={verifyOtp} className="space-y-3">
                <label className="block text-xs font-medium text-gray-700">
                  6-digit code sent to {authEmail}
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={authOtp}
                    onChange={(event) => setAuthOtp(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm tracking-widest"
                  />
                </label>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {authBusy ? 'Verifying...' : 'Verify and continue'}
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    setAuthStep('email');
                    setAuthOtp('');
                    setAuthMessage('');
                  }}
                  className="w-full py-2 text-xs font-medium text-gray-600"
                >
                  Use a different email
                </button>
              </form>
            )}

            {authStep === 'password' && (
              <form onSubmit={passwordLogin} className="space-y-3">
                <label className="block text-xs font-medium text-gray-700">
                  Email address
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Password
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={authPassword}
                    onChange={(event) => setAuthPassword(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {authBusy ? 'Signing in...' : 'Sign in'}
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    setAuthStep('forgot-email');
                    setAuthError('');
                    setAuthMessage('');
                  }}
                  className="w-full py-1 text-xs font-medium text-gray-600"
                >
                  Forgot password?
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => {
                    setAuthStep('email');
                    setAuthError('');
                    setAuthMessage('');
                  }}
                  className="w-full py-1 text-xs font-medium text-gray-600"
                >
                  Sign in with an email code
                </button>
              </form>
            )}

            {authStep === 'forgot-email' && (
              <form onSubmit={requestPasswordResetOtp} className="space-y-3">
                <label className="block text-xs font-medium text-gray-700">
                  Registered email address
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={authEmail}
                    onChange={(event) => setAuthEmail(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {authBusy ? 'Sending code...' : 'Send password reset code'}
                </button>
                <button
                  type="button"
                  disabled={authBusy}
                  onClick={() => setAuthStep('password')}
                  className="w-full py-2 text-xs font-medium text-gray-600"
                >
                  Back to sign in
                </button>
              </form>
            )}

            {authStep === 'forgot-reset' && (
              <form onSubmit={resetPassword} className="space-y-3">
                <p className="text-xs text-gray-600">
                  Enter the code sent to <strong>{authEmail}</strong> and choose a new password.
                </p>
                <label className="block text-xs font-medium text-gray-700">
                  6-digit code
                  <input
                    type="text"
                    required
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    pattern="[0-9]{6}"
                    maxLength={6}
                    value={authOtp}
                    onChange={(event) => setAuthOtp(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm tracking-widest"
                  />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  New password
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    value={authNewPassword}
                    onChange={(event) => setAuthNewPassword(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
                <label className="block text-xs font-medium text-gray-700">
                  Confirm new password
                  <input
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    autoComplete="new-password"
                    value={authPasswordConfirm}
                    onChange={(event) => setAuthPasswordConfirm(event.target.value)}
                    className="mt-1 w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
                  />
                </label>
                <button
                  type="submit"
                  disabled={authBusy}
                  className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
                >
                  {authBusy ? 'Updating password...' : 'Reset password'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </CustomerContext.Provider>
  );
}
