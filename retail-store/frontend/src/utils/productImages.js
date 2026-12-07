export function getProductImageUrls(product) {
  const imageUrls = Array.isArray(product.images)
    ? product.images
        .map((image) => (typeof image === 'string' ? image : image?.imageUrl))
        .filter(Boolean)
    : [];

  if (imageUrls.length > 0) return imageUrls;
  return product.imageUrl ? [product.imageUrl] : [];
}
