import { useEffect, useState } from 'react';
import api from '../api/axiosClient';
import AdminPageLayout from '../components/admin/AdminPageLayout';

const storeDetails = [
  ['Store name', 'Storefront'],
  ['Currency', 'Indian Rupee (INR)'],
  ['Payment method', 'Cash on delivery'],
];

export default function AdminProfilePage() {
  const [admin, setAdmin] = useState(null);
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    api.get('/api/auth/me')
      .then(({ data }) => {
        if (active) setAdmin(data.admin);
      })
      .catch((requestError) => {
        if (active) {
          setError(requestError.response?.data?.message || 'Could not load the admin profile.');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!image) {
      setPreview('');
      return undefined;
    }

    const imageUrl = URL.createObjectURL(image);
    setPreview(imageUrl);
    return () => URL.revokeObjectURL(imageUrl);
  }, [image]);

  const saveProfilePicture = async (event) => {
    event.preventDefault();
    if (!image) return;

    setError('');
    setSuccess('');
    setSaving(true);
    const formData = new FormData();
    formData.append('avatar', image);

    try {
      const { data } = await api.patch('/api/auth/me', formData);
      setAdmin(data.admin);
      setImage(null);
      setSuccess('Profile picture updated.');
      window.dispatchEvent(new CustomEvent('admin-profile-updated', { detail: data.admin }));
    } catch (requestError) {
      setError(
        requestError.response?.data?.message || 'Could not update the profile picture.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <AdminPageLayout>
      <main className="mx-auto max-w-3xl px-4 py-8">
        <h1 className="text-2xl font-extrabold text-gray-900">Admin profile</h1>
        <p className="mt-1 text-sm text-gray-600">
          Update your profile picture and review the store account details.
        </p>

        {loading ? (
          <p className="py-16 text-center text-sm text-gray-500">Loading profile...</p>
        ) : (
          <div className="mt-6 grid gap-5 md:grid-cols-2">
            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-gray-900">Profile picture</h2>
              <form onSubmit={saveProfilePicture} className="mt-5">
                <div className="flex justify-center">
                  {preview || admin?.avatarUrl ? (
                    <img
                      src={preview || admin.avatarUrl}
                      alt="Admin profile"
                      className="h-28 w-28 rounded-full border border-gray-200 object-cover"
                    />
                  ) : (
                    <div className="flex h-28 w-28 items-center justify-center rounded-full border border-gray-200 bg-gray-50 text-gray-400">
                      <svg
                        aria-hidden="true"
                        viewBox="0 0 24 24"
                        className="h-12 w-12 fill-none stroke-current"
                        strokeWidth="1.5"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      >
                        <circle cx="12" cy="8" r="3.5" />
                        <path d="M5 20a7 7 0 0 1 14 0" />
                      </svg>
                    </div>
                  )}
                </div>
                <label className="mt-5 block text-sm font-medium text-gray-700">
                  Choose a new picture
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/heic,image/heif"
                    onChange={(event) => setImage(event.target.files?.[0] || null)}
                    className="mt-2 block w-full text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-gray-100 file:px-3 file:py-2 file:text-sm file:font-semibold file:text-gray-700 hover:file:bg-gray-200"
                  />
                </label>
                <button
                  type="submit"
                  disabled={!image || saving}
                  className="mt-4 w-full rounded-xl bg-gray-900 px-4 py-3 text-sm font-semibold text-white transition hover:bg-gray-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {saving ? 'Saving...' : 'Save profile picture'}
                </button>
              </form>
            </section>

            <section className="rounded-2xl bg-white p-5 shadow-sm">
              <h2 className="text-base font-bold text-gray-900">Store details</h2>
              <dl className="mt-4 divide-y divide-gray-100">
                {storeDetails.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4 py-3 text-sm">
                    <dt className="text-gray-500">{label}</dt>
                    <dd className="text-right font-medium text-gray-900">{value}</dd>
                  </div>
                ))}
                <div className="flex justify-between gap-4 py-3 text-sm">
                  <dt className="text-gray-500">Admin email</dt>
                  <dd className="break-all text-right font-medium text-gray-900">
                    {admin?.email || 'Unavailable'}
                  </dd>
                </div>
              </dl>
              <p className="mt-3 text-xs leading-5 text-gray-500">
                Store details are managed by the store configuration and cannot be changed here.
              </p>
            </section>
          </div>
        )}

        {error && (
          <p role="alert" className="mt-5 rounded-xl bg-red-50 p-3 text-sm text-red-700">
            {error}
          </p>
        )}
        {success && (
          <p role="status" className="mt-5 rounded-xl bg-green-50 p-3 text-sm text-green-700">
            {success}
          </p>
        )}
      </main>
    </AdminPageLayout>
  );
}
