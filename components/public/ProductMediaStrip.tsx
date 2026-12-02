import type { MockProduct } from "@/lib/db/mock-data";

export function getSafeExternalUrl(raw?: string | null): string | null {
  if (!raw) return null;
  const trimmed = raw.trim();
  if (!/^https?:\/\//i.test(trimmed)) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "http:" || parsed.protocol === "https:") {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

export function getProductDisplayImages(product: Pick<MockProduct, "thumbnail" | "galleryImages">): string[] {
  const gallery = Array.isArray(product.galleryImages)
    ? product.galleryImages.map((u) => u.trim()).filter(Boolean).slice(0, 4)
    : [];
  if (gallery.length >= 2) {
    return gallery;
  }
  const single = gallery[0] || product.thumbnail?.trim();
  return single ? [single] : [];
}

interface ProductMediaStripProps {
  product: Pick<MockProduct, "titleBn" | "thumbnail" | "galleryImages">;
  className?: string;
}

export function ProductMediaStrip({ product, className = "" }: ProductMediaStripProps) {
  const images = getProductDisplayImages(product);

  if (images.length >= 2) {
    const colsClass =
      images.length === 2
        ? "grid-cols-2"
        : images.length === 3
        ? "grid-cols-3"
        : "grid-cols-4";

    return (
      <div
        className={`grid ${colsClass} gap-1 p-1 bg-[#1E2330] w-full h-full ${className}`}
      >
        {images.map((src, idx) => (
          <div key={idx} className="relative w-full h-full overflow-hidden rounded-md bg-slate-800">
            <img
              src={src}
              alt={`${product.titleBn} - ${idx + 1}`}
              className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
            />
          </div>
        ))}
      </div>
    );
  }

  return (
    <img
      src={images[0] || product.thumbnail}
      alt={product.titleBn}
      className={`w-full h-full object-cover group-hover:scale-105 transition-transform duration-300 ${className}`}
    />
  );
}
