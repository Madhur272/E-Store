import { useState } from 'react';
import api from '../../api/axiosClient';

export default function AddProductModal({ onClose, onProductCreated }) {
  const [form, setForm] = useState({
    name: '',
    sku: '',
    price: '',
    stockQuantity: '1',
    category: 'General',
    description: '',
  });
  const [imageFile, setImageFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleImageChange = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageFile(file);
    setPreviewUrl(URL.createObjectURL(file));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!imageFile) {
      setError('Please capture or choose a product photo.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, val]) => formData.append(key, val));
      formData.append('image', imageFile);

      const { data } = await api.post('/api/products', formData);
      onProductCreated(data);
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to register product');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">Register New Product</h2>
          <button onClick={onClose} className="text-gray-500 text-xl font-bold px-2">
            &times;
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          {/* Direct Phone Camera / Gallery Capture */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Product Photo *</label>
            {previewUrl ? (
              <div className="relative mb-2">
                <img
                  src={previewUrl}
                  alt="Preview"
                  className="h-44 w-full rounded-xl object-cover border"
                />
                <label className="absolute bottom-2 right-2 cursor-pointer rounded-lg bg-black/75 px-3 py-1.5 text-xs font-medium text-white">
                  Retake
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-4 text-center cursor-pointer active:bg-gray-50">
                  <span className="text-sm font-semibold text-gray-900">Open Camera</span>
                  <span className="text-xs text-gray-500">Snap photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
                <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-4 text-center cursor-pointer active:bg-gray-50">
                  <span className="text-sm font-semibold text-gray-900">Gallery</span>
                  <span className="text-xs text-gray-500">Choose file</span>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleImageChange}
                    className="hidden"
                  />
                </label>
              </div>
            )}
          </div>

          <input
            type="text"
            required
            placeholder="Product Name *"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
          />

          <div className="grid grid-cols-2 gap-2">
            <input
              type="text"
              required
              placeholder="SKU (e.g. KB-001) *"
              value={form.sku}
              onChange={(e) => setForm({ ...form, sku: e.target.value.toUpperCase() })}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm uppercase"
            />
            <input
              type="text"
              placeholder="Category"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <input
              type="number"
              required
              min="0"
              placeholder="Price (₹) *"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
            />
            <input
              type="number"
              required
              min="0"
              placeholder="Initial Stock *"
              value={form.stockQuantity}
              onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
            />
          </div>

          <textarea
            rows="2"
            placeholder="Short description (optional)"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full rounded-xl border border-gray-300 px-3.5 py-2 text-sm"
          />

          <button
            type="submit"
            disabled={submitting}
            className="w-full rounded-xl bg-gray-900 py-3 text-sm font-semibold text-white disabled:opacity-50"
          >
            {submitting ? 'Uploading & Saving...' : 'Save Product'}
          </button>
        </form>
      </div>
    </div>
  );
}