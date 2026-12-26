/**
 * MASH ECO – Global Cloudinary Image Optimization Policy
 *
 * Cloudinary Transformation Format:
 *   f_auto,q_auto:good,w_WIDTH,c_limit
 *
 * Module / Page Standard Widths:
 *   - Merchant Dashboard – Products: 100px
 *   - Merchant Dashboard – Categories: 100px
 *   - Merchant Dashboard – Avatar: 100px
 *
 * Smart Dual-Environment Routing:
 *   - In Production (VPS / Live Dashboard): Routes 100% through cdn.masheco.com/img/...
 *     so that res.cloudinary.com is never exposed in the browser.
 *   - In Development (Local Device): Routes directly to Cloudinary so local development
 *     is never blocked by local ISP DNS propagation.
 */

const IS_DEV = process.env.NODE_ENV === 'development';
const FORCE_CDN = process.env.NEXT_PUBLIC_FORCE_CDN === 'true';
const USE_CDN = !IS_DEV || FORCE_CDN;

/** CDN proxy in prod; direct Cloudinary in dev */
export const CDN_IMG_BASE = USE_CDN
  ? 'https://cdn.masheco.com/img'
  : 'https://res.cloudinary.com/dapjiys4/image/upload';

export type ImagePreset =
  | 'merchant-product'    // 80px (80x80 thumbnail)
  | 'merchant-category'   // 80px (80x80 thumbnail)
  | 'product-card'        // 300px
  | 'category-card'       // 300px
  | 'logo'                // 150px
  | 'search'              // 50px
  | 'cart';               // 50px

export const IMAGE_WIDTHS: Record<ImagePreset, number> = {
  'merchant-product': 80,
  'merchant-category': 80,
  'product-card': 300,
  'category-card': 300,
  'logo': 150,
  'search': 50,
  'cart': 50,
};

function stripCloudinaryTransforms(rawRest: string): string {
  let rest = rawRest;
  const transformSegmentRegex = /^((?:(?:[a-z]{1,4}_[^,/]+|f_auto|q_auto[^,/]*)[,;]?)+\/)/i;
  while (transformSegmentRegex.test(rest)) {
    rest = rest.replace(transformSegmentRegex, '');
  }
  return rest;
}

function mapR2VariantUrl(trimmed: string, width: number): string | null {
  const match = trimmed.match(/^(https?:\/\/media\.masheco\.com\/.+?)(?:_w\d+)?\.webp(?:\?.*)?$/i);
  if (!match || !match[1]) return null;
  const base = match[1];
  // Avatars (max 400x400) and store logos (max 512x512) are already compact WebP assets;
  // serve the canonical main URL so Merchant Dashboard & Super Dashboard share identical URLs.
  if (/\/(avatars|store\/logo)\//i.test(base)) {
    return `${base}.webp`;
  }
  if (width <= 120) return `${base}_w100.webp`;
  if (width <= 450) return `${base}_w400.webp`;
  return `${base}.webp`;
}

export function getOptimizedImageUrl(
  url?: string | null,
  presetOrWidth: ImagePreset | number = 'merchant-product',
  explicitHeight?: number
): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';

  const width =
    typeof presetOrWidth === 'number'
      ? presetOrWidth
      : IMAGE_WIDTHS[presetOrWidth] || 80;

  // Cloudflare R2 URL (pre-generated WebP variants)
  const r2Url = mapR2VariantUrl(trimmed, width);
  if (r2Url) return r2Url;

  const height = explicitHeight ?? (width <= 100 ? width : undefined);
  const transform = height
    ? `f_auto,q_auto:good,w_${width},h_${height},c_fill`
    : `f_auto,q_auto:good,w_${width},c_limit`;

  // Cloudinary upload URL
  if (trimmed.includes('res.cloudinary.com') && trimmed.includes('/image/upload/')) {
    const parts = trimmed.split('/image/upload/');
    if (parts.length === 2) {
      const rest = stripCloudinaryTransforms(parts[1]);
      return `${CDN_IMG_BASE}/${transform}/${rest}`;
    }
  }

  // Already CDN URL
  if (trimmed.includes('cdn.masheco.com/img/')) {
    const parts = trimmed.split('/img/');
    if (parts.length === 2) {
      const rest = stripCloudinaryTransforms(parts[1]);
      return `${CDN_IMG_BASE}/${transform}/${rest}`;
    }
  }

  // Optimize external Unsplash URLs (e.g. seeded catalog images) to exact dimensions
  if (trimmed.includes('unsplash.com/')) {
    try {
      const parsed = new URL(trimmed);
      parsed.searchParams.set('w', String(width));
      if (height) {
        parsed.searchParams.set('h', String(height));
        parsed.searchParams.set('fit', 'crop');
      }
      parsed.searchParams.set('q', '75');
      parsed.searchParams.set('auto', 'format');
      return parsed.toString();
    } catch {
      return trimmed;
    }
  }

  return trimmed;
}

// Semantic helper functions matching the Global Optimization Standard (80x80 preview)
export const getMerchantProductThumbnailUrl = (url?: string | null, size: number = 80) =>
  getOptimizedImageUrl(url, size, size);
export const getMerchantCategoryThumbnailUrl = (url?: string | null, size: number = 80) =>
  getOptimizedImageUrl(url, size, size);
export const getStoreLogoUrl = (url?: string | null) => getOptimizedImageUrl(url, 150);
export const getAvatarImageUrl = (
  avatar?: string | { secure_url?: string | null } | null,
): string => {
  const raw = typeof avatar === 'string' ? avatar : avatar?.secure_url || '';
  return getOptimizedImageUrl(raw, 400);
};
