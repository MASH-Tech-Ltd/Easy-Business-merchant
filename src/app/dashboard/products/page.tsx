'use client';

import { useState, useEffect } from 'react';
import { Plus, Search, Edit, Trash2, Package, ChevronLeft, ChevronRight, X, Copy, Check, Share2 } from 'lucide-react';
import Link from 'next/link';
import { api } from '@/utils/api';
import { getMerchantProductThumbnailUrl } from '@/utils/imageOptimizer';
import { useSocket } from '@/context/SocketContext';
import toast from 'react-hot-toast';
import { PageStatsGrid } from '@/components/ui/PageStatsGrid';
import { FiPackage, FiCheckCircle, FiAlertTriangle, FiXCircle } from 'react-icons/fi';

interface Product {
  _id: string;
  title: string;
  slug?: string;
  originalPrice: number;
  discountedPrice: number;
  images?: {
    secure_url: string;
  }[];
  categoryId: any;
  status?: string;
  createdAt: string;
  salesCount?: number;
  stock?: number;
  impressionsCount?: number;
  clicksCount?: number;
}

interface StoreInfo {
  slug?: string;
  customDomain?: string;
  domainStatus?: string;
  name?: string;
}

let globalProductsCache: Product[] = [];
let globalTotalPages = 1;
let globalTotalRecords = 0;
let globalStoreInfoCache: StoreInfo | null = null;

export default function ProductsPage() {
  const [products, setProducts] = useState<Product[]>(globalProductsCache);
  const [loading, setLoading] = useState(globalProductsCache.length === 0);
  
  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(globalTotalPages);
  const [totalRecords, setTotalRecords] = useState(globalTotalRecords);
  const [productStats, setProductStats] = useState({ total: 0, active: 0, lowStock: 0, outOfStock: 0 });

  // Filters
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('all');
  const [sortBy, setSortBy] = useState('');
  const [sortOrder, setSortOrder] = useState('');
  const [categories, setCategories] = useState<any[]>([]);

  // Store info for product URL copy/share
  const [storeInfo, setStoreInfo] = useState<StoreInfo | null>(globalStoreInfoCache);
  const [copiedProductId, setCopiedProductId] = useState<string | null>(null);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await api.get('/categories/my-categories?limit=1000');
        setCategories(response.data.data || []);
      } catch (e) {
        console.error('Error fetching categories:', e);
      }
    };
    const fetchStoreInfo = async () => {
      try {
        const response = await api.get('/tenants/my-store');
        if (response.data?.data) {
          globalStoreInfoCache = response.data.data;
          setStoreInfo(response.data.data);
        }
      } catch (e) {
        console.error('Error fetching store info:', e);
      }
    };
    fetchCategories();
    fetchStoreInfo();
  }, []);

  // Modals
  const [deleteProduct, setDeleteProduct] = useState<Product | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { socket } = useSocket();

  useEffect(() => {
    fetchProducts();
  }, [page, search, categoryId, sortBy, sortOrder]);

  useEffect(() => {
    if (!socket) return;

    const handleImagesUpdated = (payload: {
      productId: string;
      images: { secure_url: string }[];
      title?: string;
    }) => {
      if (!payload?.productId) return;
      setProducts((prev) => {
        const next = prev.map((p) =>
          p._id === payload.productId ? { ...p, images: payload.images } : p
        );
        globalProductsCache = next;
        return next;
      });
      toast.success(
        payload.title
          ? `Images synced for "${payload.title}"`
          : 'Product images synced!',
        { id: `img-sync-${payload.productId}` }
      );
    };

    const handleImagesFailed = (payload: {
      productId: string;
      message?: string;
      title?: string;
    }) => {
      toast.error(
        payload?.message ||
          `Failed to upload images for ${payload?.title || 'product'}`,
        { id: `img-sync-err-${payload?.productId || 'unknown'}` }
      );
    };

    socket.on('product_images_updated', handleImagesUpdated);
    socket.on('product_images_upload_failed', handleImagesFailed);

    return () => {
      socket.off('product_images_updated', handleImagesUpdated);
      socket.off('product_images_upload_failed', handleImagesFailed);
    };
  }, [socket]);

  const fetchProducts = async () => {
    if (products.length === 0) setLoading(true);
    try {
      const response = await api.get('/products/my-products', {
        params: { page, limit, search, categoryId, sortBy, sortOrder }
      });
      const newProducts = response.data.data || [];
      const newTotalPages = response.data.meta?.totalPages || 1;
      const newTotalRecords = response.data.meta?.total || 0;

      globalProductsCache = newProducts;
      globalTotalPages = newTotalPages;
      globalTotalRecords = newTotalRecords;

      setProducts(newProducts);
      setTotalPages(newTotalPages);
      setTotalRecords(newTotalRecords);
      if (response.data.meta?.stats) {
        setProductStats(response.data.meta.stats);
      }
    } catch (error) {
      console.error('Error fetching products:', error);
      toast.error('Failed to load products');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteProduct) return;
    setIsDeleting(true);
    try {
      const response = await api.delete(`/products/delete-product/${deleteProduct._id}`);
      setDeleteProduct(null);
      toast.success(response.data?.message || 'Product deleted successfully');
      fetchProducts();
    } catch (error: any) {
      console.error('Error deleting product:', error);
      toast.error(error.response?.data?.message || 'Failed to delete product');
    } finally {
      setIsDeleting(false);
    }
  };

  const getProductUrl = (product: Product): string | null => {
    if (!storeInfo?.slug) {
      toast.error('Store URL is still loading. Please try again.');
      return null;
    }

    const baseDomain = process.env.NEXT_PUBLIC_BASE_DOMAIN || 'localhost:3000';
    const protocol = process.env.NEXT_PUBLIC_BASE_DOMAIN ? 'https' : 'http';
    const customDomain = storeInfo.customDomain
      ?.trim()
      .toLowerCase()
      .replace(/^https?:\/\//, '')
      .split('/')[0];

    const isLocalhost = typeof window !== 'undefined' && window.location.hostname.includes('localhost');
    const origin =
      customDomain && storeInfo.domainStatus === 'active' && !isLocalhost
        ? `https://${customDomain}`
        : `${protocol}://${storeInfo.slug}.${baseDomain}`;

    const identifier = product.slug ? encodeURIComponent(product.slug) : product._id;
    return `${origin}/product/${identifier}`;
  };

  const copyTextToClipboard = async (text: string): Promise<boolean> => {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(text);
        return true;
      }
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.focus();
      textarea.select();
      const copied = document.execCommand('copy');
      document.body.removeChild(textarea);
      return copied;
    } catch {
      return false;
    }
  };

  const handleCopyProductUrl = async (product: Product) => {
    const url = getProductUrl(product);
    if (!url) return;

    const ok = await copyTextToClipboard(url);
    if (ok) {
      setCopiedProductId(product._id);
      toast.success('Product URL copied to clipboard!');
      setTimeout(() => {
        setCopiedProductId((prev) => (prev === product._id ? null : prev));
      }, 2000);
    } else {
      toast.error('Failed to copy product URL');
    }
  };

  const handleShareProduct = async (product: Product) => {
    const url = getProductUrl(product);
    if (!url) return;

    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: product.title,
          text: `Check out ${product.title}`,
          url,
        });
        return;
      } catch (err: any) {
        if (err?.name === 'AbortError') return;
      }
    }

    const ok = await copyTextToClipboard(url);
    if (ok) {
      toast.success('Product link copied! Ready to share.');
    } else {
      toast.error('Unable to share product URL');
    }
  };

  const getStatusBadge = (status: string) => {
    switch((status || 'ACTIVE').toUpperCase()) {
      case 'ACTIVE':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50/90 text-emerald-700 border border-emerald-200/80 capitalize whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
            Active
          </span>
        );
      case 'DRAFT':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-400" />
            Draft
          </span>
        );
      case 'OUT_OF_STOCK':
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50/90 text-rose-700 border border-rose-200/80 capitalize whitespace-nowrap">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500" />
            Out of Stock
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700 border border-gray-200 capitalize">
            <span className="w-1.5 h-1.5 rounded-full bg-gray-500" />
            {status || 'ACTIVE'}
          </span>
        );
    }
  };

  return (
    <div className="w-full h-full font-sans flex flex-col">
      <div className="bg-white border-t border-gray-200 flex-1 flex flex-col min-h-0">
        <PageStatsGrid
          items={[
            {
              label: 'Total Products',
              value: productStats.total || totalRecords,
              icon: <FiPackage className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: 'bg-slate-100',
              iconTextClass: 'text-slate-700',
            },
            {
              label: 'Active Products',
              value: productStats.active,
              icon: <FiCheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: 'bg-emerald-50',
              iconTextClass: 'text-emerald-600',
            },
            {
              label: 'Low Stock (1-3)',
              value: productStats.lowStock,
              icon: <FiAlertTriangle className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: 'bg-amber-50',
              iconTextClass: 'text-amber-600',
            },
            {
              label: 'Out of Stock',
              value: productStats.outOfStock,
              icon: <FiXCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: 'bg-rose-50',
              iconTextClass: 'text-rose-600',
            },
          ]}
        />
        {/* Filters Bar */}
        <div className="p-3 sm:p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-3 bg-[#fcfcfc] shrink-0">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              placeholder="Search products by title..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && fetchProducts()}
              className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 w-full bg-white transition-all"
            />
          </div>
          <div className="flex flex-col sm:flex-row flex-wrap items-stretch sm:items-center gap-2.5 w-full sm:w-auto mt-1 sm:mt-0">
            <div className="flex items-center gap-2 w-full sm:w-auto">
              <select 
                value={categoryId}
                onChange={(e) => {
                  setCategoryId(e.target.value);
                  setPage(1); // Reset page on filter change
                }}
                className="border border-gray-300 rounded-lg text-xs sm:text-sm px-2.5 sm:px-3 py-2 sm:py-2.5 focus:outline-none focus:border-blue-600 bg-white text-gray-600 font-medium flex-1 sm:flex-none min-w-0">
                <option value="all">All Categories</option>
                {categories.map((cat) => (
                  <option key={cat._id} value={cat._id}>{cat.name}</option>
                ))}
              </select>
              <select 
                value={`${sortBy}-${sortOrder}`}
                onChange={(e) => {
                  const [by, order] = e.target.value.split('-');
                  setSortBy(by === 'default' ? '' : by);
                  setSortOrder(order === 'default' ? '' : order);
                  setPage(1); // Reset page on sort change
                }}
                className="border border-gray-300 rounded-lg text-xs sm:text-sm px-2.5 sm:px-3 py-2 sm:py-2.5 focus:outline-none focus:border-blue-600 bg-white text-gray-600 font-medium flex-1 sm:flex-none min-w-0">
                <option value="default-default">Sort: Newest</option>
                <option value="createdAt-asc">Oldest</option>
                <option value="impressionsCount-desc">Impressions: High to Low</option>
                <option value="impressionsCount-asc">Impressions: Low to High</option>
                <option value="clicksCount-desc">Clicks: High to Low</option>
                <option value="clicksCount-asc">Clicks: Low to High</option>
                <option value="discountedPrice-asc">Price: Low to High</option>
                <option value="discountedPrice-desc">Price: High to Low</option>
                <option value="salesCount-desc">Best Selling</option>
              </select>
            </div>
            {categories.length === 0 ? (
              <button 
                onClick={() => toast.error('Please create a category first before adding products.')}
                className="bg-blue-600 text-white px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-sm whitespace-nowrap opacity-50 cursor-not-allowed w-full sm:w-auto">
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" /> Add Product
              </button>
            ) : (
              <Link href="/dashboard/products/new" className="bg-blue-600 hover:bg-blue-700 text-white px-4 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-2 shadow-sm whitespace-nowrap w-full sm:w-auto">
                <Plus className="w-4 h-4 sm:w-5 sm:h-5" /> Add Product
              </Link>
            )}
          </div>
        </div>

        {/* Mobile View (Cards) */}
        <div className="md:hidden flex-1 p-4 space-y-4 bg-gray-50/50">
          {loading ? (
            <div className="text-center py-10 text-gray-500">
              <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
              Loading products...
            </div>
          ) : products.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-xl border border-gray-200">
              <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center text-blue-600 mb-4 mx-auto">
                <Package className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-1">No products found</h3>
              <p className="text-gray-500 text-sm mb-4">You haven't added any products or none match your search.</p>
              {!search && (
                categories.length === 0 ? (
                  <Link href="/dashboard/categories" className="text-red-500 font-bold text-sm hover:underline">Create a category first</Link>
                ) : (
                  <Link href="/dashboard/products/new" className="text-blue-600 font-bold text-sm hover:underline">Add your first product</Link>
                )
              )}
            </div>
          ) : (
            products.map((product) => {
              const stockCount = product.stock || 0;
              const isLowStock = stockCount >= 1 && stockCount <= 3;
              return (
              <div
                key={product._id}
                className={`border rounded-xl p-4 shadow-sm flex flex-col gap-3 ${
                  isLowStock
                    ? 'bg-yellow-50 border-yellow-200'
                    : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex gap-4">
                  <div className="w-20 h-20 rounded-lg border border-gray-200 bg-white p-1 shrink-0 overflow-hidden">
                    <img src={getMerchantProductThumbnailUrl(product.images?.[0]?.secure_url) || '/placeholder.png'} alt={product.title} loading="lazy" decoding="async" className="w-full h-full object-cover mix-blend-multiply" />
                  </div>
                  <div className="flex-1">
                    <div className="font-bold text-gray-900 text-sm line-clamp-2 mb-1">{product.title}</div>
                    <span className="text-xs font-medium text-gray-700 bg-gray-100 px-2 py-0.5 rounded-md inline-block mb-2">
                      {product.categoryId?.name || 'Uncategorized'}
                    </span>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="font-bold text-gray-900 text-sm">৳{product.discountedPrice?.toFixed(2)}</div>
                        {product.originalPrice > product.discountedPrice && (
                          <div className="text-[10px] text-gray-400 line-through">৳{product.originalPrice?.toFixed(2)}</div>
                        )}
                      </div>
                      <div className="text-right">
                        <div className="text-xs font-bold text-gray-900">{product.salesCount || 0} Sold</div>
                        <div
                          className={`text-[10px] font-medium ${
                            isLowStock
                              ? 'text-amber-700 font-semibold'
                              : stockCount > 0
                                ? 'text-green-600'
                                : 'text-red-500'
                          }`}
                        >
                          {stockCount > 0 ? `${stockCount} in stock` : '0 in stock'}
                        </div>
                        {isLowStock && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300">
                            Low Stock Alert
                          </span>
                        )}
                        {stockCount <= 0 && (
                          <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200">
                            Out of Stock
                          </span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 pt-2 border-t border-gray-100 text-xs">
                      <span className="bg-purple-50 text-blue-600 font-semibold px-2 py-0.5 rounded">
                        {(product.impressionsCount || 0).toLocaleString()} Impressions
                      </span>
                      <span className="bg-blue-50 text-blue-600 font-semibold px-2 py-0.5 rounded">
                        {(product.clicksCount || 0).toLocaleString()} Clicks
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                  {getStatusBadge(product.status || 'ACTIVE')}
                  <div className="inline-flex items-center rounded-lg border border-gray-200/90 bg-white shadow-2xs divide-x divide-gray-200/80 overflow-hidden">
                    <button
                      type="button"
                      onClick={() => handleCopyProductUrl(product)}
                      className={`w-9 h-9 flex items-center justify-center transition-colors cursor-pointer ${
                        copiedProductId === product._id
                          ? 'bg-emerald-50 text-emerald-600'
                          : 'text-gray-500 hover:text-violet-700 hover:bg-violet-50/70'
                      }`}
                      title="Copy Product URL"
                      aria-label={`Copy URL for ${product.title}`}
                    >
                      {copiedProductId === product._id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleShareProduct(product)}
                      className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-blue-600 hover:bg-blue-50/70 transition-colors cursor-pointer"
                      title="Share Product"
                      aria-label={`Share ${product.title}`}
                    >
                      <Share2 className="w-4 h-4" />
                    </button>
                    <Link 
                      href={`/dashboard/products/${product._id}/edit`}
                      className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                      title="Edit Product"
                    >
                      <Edit className="w-4 h-4" />
                    </Link>
                    <button 
                      onClick={() => setDeleteProduct(product)}
                      className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50/80 transition-colors cursor-pointer"
                      title="Delete Product"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
              );
            })
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider border-b border-gray-200">
                <th className="px-6 py-4 font-bold">Product</th>
                <th className="px-6 py-4 font-bold">Category</th>
                <th className="px-4 py-4 font-bold whitespace-nowrap">Impressions</th>
                <th className="px-4 py-4 font-bold whitespace-nowrap">Clicks</th>
                <th className="px-4 py-4 font-bold whitespace-nowrap">Sales & Stock</th>
                <th className="px-6 py-4 font-bold">Price</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={8} className="text-center py-20 text-gray-500">
                    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                    Loading products...
                  </td>
                </tr>
              ) : products.length === 0 ? (
                <tr>
                  <td colSpan={8} className="text-center py-20">
                    <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center text-blue-600 mb-4 mx-auto">
                      <Package className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">No products found</h3>
                    <p className="text-gray-500 text-sm mb-4">You haven't added any products or none match your search.</p>
                    {!search && (
                      categories.length === 0 ? (
                        <Link href="/dashboard/categories" className="text-red-500 font-bold text-sm hover:underline">Create a category first</Link>
                      ) : (
                        <Link href="/dashboard/products/new" className="text-blue-600 font-bold text-sm hover:underline">Add your first product</Link>
                      )
                    )}
                  </td>
                </tr>
              ) : (
                products.map((product) => {
                  const stockCount = product.stock || 0;
                  const isLowStock = stockCount >= 1 && stockCount <= 3;
                  return (
                  <tr
                    key={product._id}
                    className={`transition-colors group ${
                      isLowStock
                        ? 'bg-yellow-50 hover:bg-yellow-100/70'
                        : 'hover:bg-gray-50/80'
                    }`}
                  >
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-4">
                        <div className="w-12 h-12 rounded-lg border border-gray-200 bg-white p-1 shrink-0 overflow-hidden">
                          <img src={getMerchantProductThumbnailUrl(product.images?.[0]?.secure_url) || '/placeholder.png'} alt={product.title} loading="lazy" decoding="async" className="w-full h-full object-cover mix-blend-multiply" />
                        </div>
                        <div className="font-bold text-gray-900 text-sm line-clamp-2">{product.title}</div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm font-medium text-gray-700 bg-gray-100 px-2.5 py-1 rounded-md">
                        {product.categoryId?.name || 'Uncategorized'}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="font-semibold text-gray-900 text-sm">
                        {(product.impressionsCount || 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <span className="font-semibold text-gray-900 text-sm">
                        {(product.clicksCount || 0).toLocaleString()}
                      </span>
                    </td>
                    <td className="px-4 py-4 whitespace-nowrap">
                      <div className="text-sm font-bold text-gray-900">{product.salesCount || 0} Sold</div>
                      <div
                        className={`text-xs mt-0.5 font-medium ${
                          isLowStock
                            ? 'text-amber-700 font-semibold'
                            : stockCount > 0
                              ? 'text-green-600'
                              : 'text-red-500'
                        }`}
                      >
                        {stockCount > 0 ? `${stockCount} in stock` : '0 in stock'}
                      </div>
                      {isLowStock && (
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-amber-100 text-amber-800 border border-amber-300 whitespace-nowrap">
                          Low Stock Alert
                        </span>
                      )}
                      {stockCount <= 0 && (
                        <span className="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold bg-red-100 text-red-700 border border-red-200 whitespace-nowrap">
                          Out of Stock
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900 text-sm">৳{product.discountedPrice?.toFixed(2)}</div>
                      {product.originalPrice > product.discountedPrice && (
                        <div className="text-xs text-gray-400 line-through mt-0.5">৳{product.originalPrice?.toFixed(2)}</div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      {getStatusBadge(product.status || 'ACTIVE')}
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="inline-flex items-center rounded-lg border border-gray-200/90 bg-white shadow-2xs divide-x divide-gray-200/80 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => handleCopyProductUrl(product)}
                          className={`w-9 h-9 flex items-center justify-center transition-colors tooltip cursor-pointer ${
                            copiedProductId === product._id
                              ? 'bg-emerald-50 text-emerald-600'
                              : 'text-gray-500 hover:text-violet-700 hover:bg-violet-50/70'
                          }`}
                          title="Copy Product URL"
                          aria-label={`Copy URL for ${product.title}`}
                        >
                          {copiedProductId === product._id ? <Check className="w-4 h-4" /> : <Copy className="w-4 h-4" />}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleShareProduct(product)}
                          className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-blue-600 hover:bg-blue-50/70 transition-colors tooltip cursor-pointer"
                          title="Share Product"
                          aria-label={`Share ${product.title}`}
                        >
                          <Share2 className="w-4 h-4" />
                        </button>
                        <Link 
                          href={`/dashboard/products/${product._id}/edit`}
                          className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors tooltip"
                          title="Edit Product"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button 
                          onClick={() => setDeleteProduct(product)}
                          className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50/80 transition-colors tooltip cursor-pointer"
                          title="Delete Product"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && products.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex flex-col md:flex-row items-center justify-between gap-4 shrink-0 mt-auto">
            <div className="text-sm text-gray-500 font-medium whitespace-nowrap">
              Showing <span className="font-bold text-gray-900">{(page - 1) * limit + 1}</span> to <span className="font-bold text-gray-900">{Math.min(page * limit, totalRecords)}</span> of <span className="font-bold text-gray-900">{totalRecords}</span> results
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full">
              <button 
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page === 1}
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              
              {[...Array(totalPages)].map((_, i) => {
                if (totalPages > 10) {
                  if (i !== 0 && i !== totalPages - 1 && (i < page - 3 || i > page + 1)) {
                    if (i === page - 4 || i === page + 2) return <span key={i} className="px-1 flex items-end">...</span>;
                    return null;
                  }
                }

                return (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border text-sm font-semibold transition-colors ${
                      page === i + 1 
                        ? 'bg-blue-600 border-blue-600 text-white shadow-sm' 
                        : 'border-gray-200 bg-white text-gray-600 hover:bg-gray-50'
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}

              <button 
                onClick={() => setPage(p => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Product Modal */}
      {deleteProduct && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl text-center">
            <div className="p-8">
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-5">
                <Trash2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">Delete Product?</h2>
              <p className="text-sm text-gray-500">
                Are you sure you want to delete <span className="font-bold text-gray-700">{deleteProduct.title}</span>? This action cannot be undone.
              </p>
            </div>
            <div className="p-5 border-t border-gray-100 bg-gray-50 flex gap-3">
              <button 
                onClick={() => setDeleteProduct(null)}
                className="flex-1 py-3 text-sm font-bold text-gray-600 hover:bg-gray-200 rounded-xl transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleDelete}
                disabled={isDeleting}
                className="flex-1 py-3 text-sm font-bold bg-red-600 text-white hover:bg-red-700 rounded-xl transition-colors shadow-md disabled:opacity-50"
              >
                {isDeleting ? "Deleting..." : "Yes, Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
