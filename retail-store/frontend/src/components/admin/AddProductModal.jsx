import { useEffect, useRef, useState } from 'react';
import api from '../../api/axiosClient';

const getInitialImages = (product) => {
  if (!product) return [];

  if (product.images?.length) {
    return product.images.map(({ imageUrl, cloudinaryPublicId }) => ({
      file: null,
      previewUrl: imageUrl,
      publicId: cloudinaryPublicId,
    }));
  }

  return product.imageUrl
    ? [{
        file: null,
        previewUrl: product.imageUrl,
        publicId: product.cloudinaryPublicId,
      }]
    : [];
};

export default function AddProductModal({
  onClose,
  onProductCreated,
  onProductUpdated,
  product = null,
}) {
  const [form, setForm] = useState({
    name: product?.name || '',
    sku: product?.sku || '',
    price: product?.price ?? '',
    stockQuantity: product?.stockQuantity ?? '1',
    category: product?.category || 'General',
    description: product?.description || '',
  });
  const [images, setImages] = useState(() => getInitialImages(product));
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const previewUrls = useRef(new Set());

  useEffect(() => () => {
    previewUrls.current.forEach((url) => URL.revokeObjectURL(url));
  }, []);

  const handleImagesChange = (event) => {
    const files = Array.from(event.target.files || []);
    event.target.value = '';
    if (files.length === 0) return;

    if (images.length + files.length > 5) {
      setError('You can add up to 5 product photos.');
      return;
    }

    const newImages = files.map((file) => {
      const previewUrl = URL.createObjectURL(file);
      previewUrls.current.add(previewUrl);
      return { file, previewUrl };
    });

    setImages((currentImages) => [...currentImages, ...newImages]);
    setError('');
  };

  const removeImage = (indexToRemove) => {
    const removedImage = images[indexToRemove];
    if (!removedImage) return;

    if (removedImage.file) {
      URL.revokeObjectURL(removedImage.previewUrl);
      previewUrls.current.delete(removedImage.previewUrl);
    }
    setImages((currentImages) =>
      currentImages.filter((_, index) => index !== indexToRemove)
    );
  };

  const moveImage = (index, offset) => {
    setImages((currentImages) => {
      const targetIndex = index + offset;
      if (targetIndex < 0 || targetIndex >= currentImages.length) {
        return currentImages;
      }

      const reorderedImages = [...currentImages];
      [reorderedImages[index], reorderedImages[targetIndex]] = [
        reorderedImages[targetIndex],
        reorderedImages[index],
      ];
      return reorderedImages;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (images.length === 0) {
      setError('A product must have at least one photo.');
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const formData = new FormData();
      Object.entries(form).forEach(([key, val]) => formData.append(key, val));
      if (product) formData.delete('stockQuantity');

      let newImageIndex = 0;
      const imageOrder = images.map(({ file, publicId }) => {
        if (file) {
          formData.append('images', file);
          return `new:${newImageIndex++}`;
        }
        return `existing:${publicId}`;
      });

      if (product) {
        formData.append('imageOrder', JSON.stringify(imageOrder));
        const { data } = await api.patch(`/api/products/${product._id}`, formData);
        onProductUpdated(data);
      } else {
        const { data } = await api.post('/api/products', formData);
        onProductCreated(data);
      }
      onClose();
    } catch (err) {
      setError(err.response?.data?.message || `Failed to ${product ? 'update' : 'register'} product`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/60 p-0 sm:p-4">
      <div className="w-full max-w-md max-h-[92vh] overflow-y-auto rounded-t-2xl sm:rounded-2xl bg-white p-5 shadow-xl">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-gray-900">
            {product ? 'Edit Product' : 'Register New Product'}
          </h2>
          <button onClick={onClose} className="text-gray-500 text-xl font-bold px-2">
            &times;
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-lg bg-red-50 p-2.5 text-sm text-red-700">{error}</div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Product Photos * ({images.length}/5)
            </label>
            <p className="mb-2 text-xs text-gray-500">
              The first photo is the cover image. Rearrange photos with the arrows.
            </p>

            {images.length > 0 && (
              <div className="mb-2 grid grid-cols-3 gap-2">
                {images.map(({ previewUrl }, index) => (
                  <div key={previewUrl} className="relative">
                    <img
                      src={previewUrl}
                      alt={`Product photo ${index + 1}`}
                      className="h-28 w-full rounded-xl border object-cover"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      aria-label={`Remove product photo ${index + 1}`}
                      className="absolute right-1 top-1 rounded-full bg-black/75 px-2 py-1 text-xs font-semibold text-white"
                    >
                      &times;
                    </button>
                    <div className="absolute bottom-1 left-1 flex gap-1">
                      <button
                        type="button"
                        onClick={() => moveImage(index, -1)}
                        disabled={index === 0}
                        aria-label={`Move product photo ${index + 1} earlier`}
                        className="rounded bg-black/75 px-2 py-1 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        ↑
                      </button>
                      <button
                        type="button"
                        onClick={() => moveImage(index, 1)}
                        disabled={index === images.length - 1}
                        aria-label={`Move product photo ${index + 1} later`}
                        className="rounded bg-black/75 px-2 py-1 text-xs font-semibold text-white disabled:opacity-40"
                      >
                        ↓
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {images.length < 5 && (
              <div className="grid grid-cols-2 gap-2">
                <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-4 text-center cursor-pointer active:bg-gray-50">
                  <span className="text-sm font-semibold text-gray-900">Open Camera</span>
                  <span className="text-xs text-gray-500">Take a photo</span>
                  <input
                    type="file"
                    accept="image/*"
                    capture="environment"
                    onChange={handleImagesChange}
                    className="hidden"
                  />
                </label>
                <label className="flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 p-4 text-center cursor-pointer active:bg-gray-50">
                  <span className="text-sm font-semibold text-gray-900">Gallery</span>
                  <span className="text-xs text-gray-500">Choose photo(s)</span>
                  <input
                    type="file"
                    accept="image/*"
                    multiple
                    onChange={handleImagesChange}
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

          <div className={`grid ${product ? 'grid-cols-1' : 'grid-cols-2'} gap-2`}>
            <input
              type="number"
              required
              min="0"
              placeholder="Price (₹) *"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
            />
            {!product && (
              <input
                type="number"
                required
                min="0"
                placeholder="Initial Stock *"
                value={form.stockQuantity}
                onChange={(e) => setForm({ ...form, stockQuantity: e.target.value })}
                className="w-full rounded-xl border border-gray-300 px-3.5 py-2.5 text-sm"
              />
            )}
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
            {submitting
              ? (product ? 'Saving changes...' : 'Uploading & Saving...')
              : (product ? 'Save Changes' : 'Save Product')}
          </button>
        </form>
      </div>
    </div>
  );
}