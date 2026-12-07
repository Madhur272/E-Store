import { useEffect, useState } from 'react';
import api from '../api/axiosClient';
import CustomerPageLayout from '../components/customer/CustomerPageLayout';
import { useCustomer } from '../components/customer/CustomerContext';

const emptyAddress = {
  addressLine1: '',
  addressLine2: '',
  city: '',
  state: '',
  postalCode: '',
  country: '',
};

const fieldClass =
  'mt-1 w-full rounded-xl border border-gray-300 bg-white px-3.5 py-2.5 text-sm focus:border-gray-900 focus:outline-none';

export default function CustomerProfilePage() {
  const { profile, authLoading, openSignIn, updateProfile } = useCustomer();
  const [name, setName] = useState('');
  const [mobile, setMobile] = useState('');
  const [address, setAddress] = useState(emptyAddress);
  const [avatarFile, setAvatarFile] = useState(null);
  const [removeAvatar, setRemoveAvatar] = useState(false);
  const [avatarPreview, setAvatarPreview] = useState('');
  const [hasPassword, setHasPassword] = useState(false);
  const [savingProfile, setSavingProfile] = useState(false);
  const [profileError, setProfileError] = useState('');
  const [profileMessage, setProfileMessage] = useState('');
  const [passwordOtpSent, setPasswordOtpSent] = useState(false);
  const [passwordOtp, setPasswordOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordBusy, setPasswordBusy] = useState(false);
  const [passwordError, setPasswordError] = useState('');
  const [passwordMessage, setPasswordMessage] = useState('');

  useEffect(() => {
    if (!profile) return;
    setName(profile.name || '');
    setMobile(profile.mobile || '');
    setAddress({ ...emptyAddress, ...profile.address });
    setHasPassword(Boolean(profile.hasPassword));
  }, [profile]);

  useEffect(() => {
    if (!avatarFile) {
      setAvatarPreview('');
      return undefined;
    }

    const objectUrl = URL.createObjectURL(avatarFile);
    setAvatarPreview(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [avatarFile]);

  const handleAddressChange = (event) => {
    const { name: field, value } = event.target;
    setAddress((currentAddress) => ({ ...currentAddress, [field]: value }));
  };

  const saveProfile = async (event) => {
    event.preventDefault();
    setSavingProfile(true);
    setProfileError('');
    setProfileMessage('');

    try {
      const formData = new FormData();
      formData.append('name', name.trim());
      formData.append('mobile', mobile.trim());
      formData.append('address', JSON.stringify(address));
      formData.append('removeAvatar', String(removeAvatar));
      if (avatarFile) formData.append('avatar', avatarFile);
      await updateProfile(formData);
      setAvatarFile(null);
      setRemoveAvatar(false);
      setProfileMessage('Your profile has been updated.');
    } catch (error) {
      setProfileError(error.response?.data?.message || 'Could not update your profile.');
    } finally {
      setSavingProfile(false);
    }
  };

  const requestPasswordOtp = async (event) => {
    event.preventDefault();
    setPasswordBusy(true);
    setPasswordError('');
    setPasswordMessage('');

    try {
      const { data } = await api.post('/api/customers/auth/request-password-reset', {
        email: profile.email,
      });
      setPasswordOtpSent(true);
      setPasswordMessage(data.message);
    } catch (error) {
      setPasswordError(
        error.response?.data?.message || 'Could not request a password reset code.'
      );
    } finally {
      setPasswordBusy(false);
    }
  };

  const savePassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      setPasswordError('The passwords do not match.');
      return;
    }

    setPasswordBusy(true);
    setPasswordError('');
    setPasswordMessage('');
    try {
      const { data } = await api.post('/api/customers/auth/reset-password', {
        email: profile.email,
        otp: passwordOtp.trim(),
        password: newPassword,
      });
      setHasPassword(true);
      setPasswordOtpSent(false);
      setPasswordOtp('');
      setNewPassword('');
      setConfirmPassword('');
      setPasswordMessage(data.message);
    } catch (error) {
      setPasswordError(error.response?.data?.message || 'Could not update your password.');
    } finally {
      setPasswordBusy(false);
    }
  };

  return (
    <CustomerPageLayout>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-extrabold text-gray-900">My profile</h1>
        <p className="mt-1 text-sm text-gray-600">
          Keep your contact and delivery details up to date.
        </p>

        {authLoading ? (
          <p className="mt-8 rounded-2xl bg-white p-6 text-sm text-gray-500 shadow-sm">
            Loading your profile...
          </p>
        ) : !profile ? (
          <div className="mt-8 rounded-2xl bg-white p-6 text-center shadow-sm">
            <p className="text-sm text-gray-600">Sign in to view and edit your profile.</p>
            <button
              type="button"
              onClick={openSignIn}
              className="mt-4 rounded-xl bg-gray-900 px-5 py-2.5 text-sm font-semibold text-white"
            >
              Sign in
            </button>
          </div>
        ) : (
          <div className="mt-6 space-y-6">
            <form onSubmit={saveProfile} className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
              <h2 className="text-base font-bold text-gray-900">Personal details</h2>
              <div className="mt-5 flex flex-wrap items-center gap-4">
                <div className="flex h-20 w-20 items-center justify-center overflow-hidden rounded-full bg-gray-100 text-2xl font-bold text-gray-500">
                  {(avatarPreview || (!removeAvatar && profile.avatarUrl)) ? (
                    <img
                      src={avatarPreview || profile.avatarUrl}
                      alt="Profile"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    (name || profile.email).charAt(0).toUpperCase()
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <label className="cursor-pointer rounded-lg border border-gray-300 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                    Add or change photo
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                      className="sr-only"
                      onChange={(event) => {
                        const file = event.target.files?.[0] || null;
                        if (file && file.size > 10 * 1024 * 1024) {
                          setProfileError('Profile photos must be 10 MB or smaller.');
                          event.target.value = '';
                          return;
                        }
                        setProfileError('');
                        setAvatarFile(file);
                        if (file) setRemoveAvatar(false);
                      }}
                    />
                  </label>
                  {(avatarFile || profile.avatarUrl) && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarFile(null);
                        setRemoveAvatar(true);
                      }}
                      className="text-xs font-medium text-rose-700 hover:text-rose-900"
                    >
                      Remove photo
                    </button>
                  )}
                  <p className="w-full text-xs text-gray-500">Optional. Maximum 10 MB.</p>
                </div>
              </div>

              {profileError && (
                <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {profileError}
                </p>
              )}
              {profileMessage && (
                <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                  {profileMessage}
                </p>
              )}

              <div className="mt-5 grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-medium text-gray-700">
                  Name <span className="text-rose-600">*</span>
                  <input
                    type="text"
                    autoComplete="name"
                    required
                    maxLength={100}
                    value={name}
                    onChange={(event) => setName(event.target.value)}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  Email address <span className="text-rose-600">*</span>
                  <input
                    type="email"
                    value={profile.email}
                    readOnly
                    disabled
                    className={`${fieldClass} cursor-not-allowed bg-gray-100 text-gray-500`}
                  />
                  <span className="mt-1 block text-[11px] text-gray-500">
                    Verified email addresses cannot be changed.
                  </span>
                </label>
                <label className="text-xs font-medium text-gray-700 sm:col-span-2">
                  Mobile number <span className="text-rose-600">*</span>
                  <input
                    type="tel"
                    autoComplete="tel"
                    required
                    value={mobile}
                    onChange={(event) => setMobile(event.target.value)}
                    className={fieldClass}
                  />
                </label>
              </div>

              <h3 className="mt-7 text-sm font-bold text-gray-900">Address (optional)</h3>
              <div className="mt-3 grid gap-4 sm:grid-cols-2">
                <label className="text-xs font-medium text-gray-700 sm:col-span-2">
                  Address line 1
                  <input
                    name="addressLine1"
                    autoComplete="address-line1"
                    value={address.addressLine1}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700 sm:col-span-2">
                  Address line 2
                  <input
                    name="addressLine2"
                    autoComplete="address-line2"
                    value={address.addressLine2}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  City
                  <input
                    name="city"
                    autoComplete="address-level2"
                    value={address.city}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  State / region
                  <input
                    name="state"
                    autoComplete="address-level1"
                    value={address.state}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  Postal code
                  <input
                    name="postalCode"
                    autoComplete="postal-code"
                    value={address.postalCode}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
                <label className="text-xs font-medium text-gray-700">
                  Country
                  <input
                    name="country"
                    autoComplete="country-name"
                    value={address.country}
                    onChange={handleAddressChange}
                    className={fieldClass}
                  />
                </label>
              </div>

              <button
                type="submit"
                disabled={savingProfile}
                className="mt-6 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
              >
                {savingProfile ? 'Saving...' : 'Save profile'}
              </button>
            </form>

            <section className="rounded-2xl bg-white p-5 shadow-sm sm:p-7">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-base font-bold text-gray-900">Password</h2>
                  <p className="mt-1 text-sm text-gray-600">
                    {hasPassword ? 'Password sign-in is enabled.' : 'Set a password for faster sign-in.'}
                  </p>
                </div>
                {!passwordOtpSent && (
                  <form onSubmit={requestPasswordOtp}>
                    <button
                      type="submit"
                      disabled={passwordBusy}
                      className="rounded-xl border border-gray-300 px-4 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50 disabled:opacity-50"
                    >
                      {passwordBusy ? 'Sending code...' : hasPassword ? 'Reset password' : 'Set password'}
                    </button>
                  </form>
                )}
              </div>

              {passwordError && (
                <p role="alert" className="mt-4 rounded-lg bg-red-50 p-3 text-sm text-red-700">
                  {passwordError}
                </p>
              )}
              {passwordMessage && (
                <p role="status" className="mt-4 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">
                  {passwordMessage}
                </p>
              )}

              {passwordOtpSent && (
                <form onSubmit={savePassword} className="mt-4 grid gap-4 sm:grid-cols-2">
                  <p className="text-xs text-gray-600 sm:col-span-2">
                    Enter the code sent to your verified email, {profile.email}.
                  </p>
                  <label className="text-xs font-medium text-gray-700 sm:col-span-2">
                    6-digit email code
                    <input
                      type="text"
                      required
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      pattern="[0-9]{6}"
                      maxLength={6}
                      value={passwordOtp}
                      onChange={(event) => setPasswordOtp(event.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    New password
                    <input
                      type="password"
                      required
                      minLength={8}
                      maxLength={72}
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(event) => setNewPassword(event.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <label className="text-xs font-medium text-gray-700">
                    Confirm password
                    <input
                      type="password"
                      required
                      minLength={8}
                      maxLength={72}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(event) => setConfirmPassword(event.target.value)}
                      className={fieldClass}
                    />
                  </label>
                  <div className="flex gap-3 sm:col-span-2">
                    <button
                      type="submit"
                      disabled={passwordBusy}
                      className="rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
                    >
                      {passwordBusy ? 'Saving...' : 'Save password'}
                    </button>
                    <button
                      type="button"
                      disabled={passwordBusy}
                      onClick={() => {
                        setPasswordOtpSent(false);
                        setPasswordError('');
                        setPasswordMessage('');
                      }}
                      className="rounded-xl border border-gray-300 px-5 py-3 text-sm font-semibold text-gray-700"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              )}
            </section>
          </div>
        )}
      </main>
    </CustomerPageLayout>
  );
}
