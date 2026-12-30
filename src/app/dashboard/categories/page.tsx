"use client";

import { useState, useEffect } from "react";
import {
  Plus,
  Search,
  Edit,
  Trash2,
  ListTree,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import Link from "next/link";
import { api } from "@/utils/api";
import { getMerchantCategoryThumbnailUrl } from '@/utils/imageOptimizer';
import { useSocket } from "@/context/SocketContext";
import toast from "react-hot-toast";
import { PageStatsGrid } from "@/components/ui/PageStatsGrid";
import { FiGrid, FiCheckCircle, FiPauseCircle, FiBox } from "react-icons/fi";

interface Category {
  _id: string;
  name: string;
  image: {
    secure_url: string;
  };
  createdAt: string;
  status?: string;
  productCount?: number;
}

let globalCategoriesCache: Category[] = [];
let globalTotalPages = 1;
let globalTotalRecords = 0;

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>(
    globalCategoriesCache,
  );
  const [loading, setLoading] = useState(globalCategoriesCache.length === 0);

  // Pagination
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [totalPages, setTotalPages] = useState(globalTotalPages);
  const [totalRecords, setTotalRecords] = useState(globalTotalRecords);
  const [categoryStats, setCategoryStats] = useState({ total: 0, active: 0, inactive: 0, products: 0 });

  // Filters
  const [search, setSearch] = useState("");
  const { socket } = useSocket();

  // Modals
  const [deleteCategory, setDeleteCategory] = useState<Category | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, [page, search]);

  useEffect(() => {
    if (!socket) return;

    const handleCategoryImageUpdated = (payload: {
      categoryId: string;
      image: { secure_url: string; public_id?: string };
      name?: string;
    }) => {
      if (!payload?.categoryId) return;
      setCategories((prev) => {
        const next = prev.map((c) =>
          c._id === payload.categoryId ? { ...c, image: payload.image } : c
        );
        globalCategoriesCache = next;
        return next;
      });
      toast.success(
        payload.name
          ? `Image synced for "${payload.name}"`
          : "Category image synced!",
        { id: `cat-img-sync-${payload.categoryId}` }
      );
    };

    const handleCategoryImageFailed = (payload: {
      categoryId: string;
      message?: string;
      name?: string;
    }) => {
      toast.error(
        payload?.message ||
          `Failed to upload image for ${payload?.name || "category"}`,
        { id: `cat-img-sync-err-${payload?.categoryId || "unknown"}` }
      );
    };

    socket.on("category_image_updated", handleCategoryImageUpdated);
    socket.on("category_image_upload_failed", handleCategoryImageFailed);

    return () => {
      socket.off("category_image_updated", handleCategoryImageUpdated);
      socket.off("category_image_upload_failed", handleCategoryImageFailed);
    };
  }, [socket]);

  const fetchCategories = async () => {
    if (categories.length === 0) setLoading(true);
    try {
      const response = await api.get("/categories/my-categories", {
        params: { page, limit, search },
      });
      const newCategories = response.data.data || [];
      const newTotalPages = response.data.meta?.totalPages || 1;
      const newTotalRecords = response.data.meta?.total || 0;

      globalCategoriesCache = newCategories;
      globalTotalPages = newTotalPages;
      globalTotalRecords = newTotalRecords;

      setCategories(newCategories);
      setTotalPages(newTotalPages);
      setTotalRecords(newTotalRecords);
      if (response.data.meta?.stats) {
        setCategoryStats(response.data.meta.stats);
      }
    } catch (error) {
      console.error("Error fetching categories:", error);
      toast.error("Failed to load categories");
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteCategory) return;
    setIsDeleting(true);
    try {
      // Assuming a delete endpoint exists. If not, this might need adjustment.
      const response = await api.delete(
        `/categories/delete-category/${deleteCategory._id}`,
      );
      setDeleteCategory(null);
      toast.success(response.data?.message || "Category deleted successfully");
      fetchCategories();
    } catch (error: any) {
      console.error("Error deleting category:", error);
      toast.error(error.response?.data?.message || "Failed to delete category");
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="w-full h-full font-sans flex flex-col">
      <div className="bg-white border-t border-gray-200 flex-1 flex flex-col min-h-0">
        <PageStatsGrid
          items={[
            {
              label: "Total Categories",
              value: categoryStats.total || totalRecords,
              icon: <FiGrid className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: "bg-slate-100",
              iconTextClass: "text-slate-700",
            },
            {
              label: "Active Categories",
              value: categoryStats.active,
              icon: <FiCheckCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: "bg-emerald-50",
              iconTextClass: "text-emerald-600",
            },
            {
              label: "Inactive / Draft",
              value: categoryStats.inactive,
              icon: <FiPauseCircle className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: "bg-amber-50",
              iconTextClass: "text-amber-600",
            },
            {
              label: "Active Products",
              value: categoryStats.products,
              icon: <FiBox className="w-4 h-4 sm:w-5 sm:h-5" />,
              iconBgClass: "bg-blue-50",
              iconTextClass: "text-blue-600",
            },
          ]}
        />
        {/* Filters Bar */}
        <div className="p-3 sm:p-4 border-b border-gray-200 flex flex-col sm:flex-row justify-between items-center gap-3 bg-[#fcfcfc] shrink-0">
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-gray-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Search categories by name..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && fetchCategories()}
              className="pl-9 pr-4 py-2 border border-gray-300 rounded-lg text-xs sm:text-sm focus:outline-none focus:border-blue-600 focus:ring-1 focus:ring-blue-600 w-full bg-white transition-all"
            />
          </div>
          <div className="flex items-center gap-2.5 w-full sm:w-auto mt-1 sm:mt-0">
            <select className="border border-gray-300 rounded-lg text-xs sm:text-sm px-3 py-2 sm:py-2.5 focus:outline-none focus:border-blue-600 bg-white text-gray-600 font-medium flex-1 sm:flex-none min-w-0">
              <option>Sort by: Newest</option>
            </select>
            <Link
              href="/dashboard/categories/new"
              className="bg-blue-600 hover:bg-blue-700 text-white px-3.5 sm:px-5 py-2 sm:py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-colors flex items-center justify-center gap-1.5 shadow-sm whitespace-nowrap flex-1 sm:flex-none"
            >
              <Plus className="w-4 h-4 sm:w-5 sm:h-5" /> Add Category
            </Link>
          </div>
        </div>

        {/* Mobile View (Cards) */}
        <div className="md:hidden flex-1 p-3 sm:p-4 space-y-3 bg-gray-50/50 overflow-y-auto">
          {loading ? (
            <div className="text-center py-10 text-gray-500">
              <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
              Loading categories...
            </div>
          ) : categories.length === 0 ? (
            <div className="text-center py-10 bg-white rounded-xl border border-gray-200">
              <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-blue-600 mb-4 mx-auto">
                <ListTree className="w-8 h-8" />
              </div>
              <h3 className="text-lg font-medium text-gray-900 mb-1">
                No categories found
              </h3>
              <p className="text-gray-500 text-sm mb-4">
                You haven't created any categories or none match your search.
              </p>
              {!search && (
                <Link
                  href="/dashboard/categories/new"
                  className="text-blue-600 font-bold text-sm hover:underline"
                >
                  Create your first category
                </Link>
              )}
            </div>
          ) : (
            categories.map((category) => (
              <div
                key={category._id}
                className="bg-white border border-gray-200 rounded-xl p-3 shadow-sm flex flex-col gap-2 relative"
              >
                <div className="flex gap-3 items-start pr-16">
                  {category.image?.secure_url ? (
                    <div className="w-12 h-12 rounded-lg border border-gray-200 bg-white p-0.5 shrink-0 overflow-hidden">
                      <img
                        src={getMerchantCategoryThumbnailUrl(category.image.secure_url)} loading="lazy" decoding="async"
                        alt={category.name}
                        className="w-full h-full object-cover rounded mix-blend-multiply"
                      />
                    </div>
                  ) : (
                    <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-400 shrink-0">
                      <ListTree className="w-6 h-6" />
                    </div>
                  )}
                  <div className="flex-1 pt-0.5">
                    <div className="font-bold text-gray-900 text-sm mb-1 line-clamp-1">
                      {category.name}
                    </div>
                    <span
                      className={`inline-flex items-center px-1.5 py-0.5 rounded text-[9px] uppercase tracking-wider font-bold ${
                        category.status === "DRAFT"
                          ? "bg-amber-100 text-amber-800"
                          : category.status === "INACTIVE"
                            ? "bg-rose-100 text-rose-800"
                            : "bg-green-100 text-green-800"
                      }`}
                    >
                      {category.status === "DRAFT"
                        ? "Draft"
                        : category.status === "INACTIVE"
                          ? "Inactive"
                          : "Active"}
                    </span>
                  </div>
                </div>

                {/* Action Buttons Top Right */}
                <div className="absolute top-3 right-3 inline-flex items-center rounded-lg border border-gray-200 bg-white divide-x divide-gray-200 overflow-hidden">
                  <Link
                    href={`/dashboard/categories/${category._id}/edit`}
                    className="w-7 h-7 flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors"
                    title="Edit Category"
                  >
                    <Edit className="w-3.5 h-3.5" />
                  </Link>
                  <button
                    onClick={() => setDeleteCategory(category)}
                    className="w-7 h-7 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50/80 transition-colors cursor-pointer"
                    title="Delete Category"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="flex justify-between items-center bg-gray-50 p-2 rounded-lg border border-gray-100 mt-1">
                  <div>
                    <div className="text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-0.5">
                      Products
                    </div>
                    <div className="font-bold text-gray-900 text-xs">
                      {category.productCount || 0}
                    </div>
                  </div>
                  <div className="text-right">
                    <div className="text-[9px] text-gray-400 uppercase tracking-wider font-bold mb-0.5">
                      Created At
                    </div>
                    <div className="text-xs font-medium text-gray-700">
                      {new Date(category.createdAt).toLocaleDateString("en-GB")}
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto flex-1">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-gray-50 text-gray-600 text-xs uppercase tracking-wider border-b border-gray-200">
                <th className="px-6 py-4 font-bold w-20">Image</th>
                <th className="px-6 py-4 font-bold">Category Name</th>
                <th className="px-6 py-4 font-bold">Status</th>
                <th className="px-6 py-4 font-bold">Total Products</th>
                <th className="px-6 py-4 font-bold">Created At</th>
                <th className="px-6 py-4 font-bold text-center">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="text-center py-20 text-gray-500">
                    <div className="w-8 h-8 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
                    Loading categories...
                  </td>
                </tr>
              ) : categories.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-20">
                    <div className="w-16 h-16 bg-slate-50 rounded-full flex items-center justify-center text-blue-600 mb-4 mx-auto">
                      <ListTree className="w-8 h-8" />
                    </div>
                    <h3 className="text-lg font-medium text-gray-900 mb-1">
                      No categories found
                    </h3>
                    <p className="text-gray-500 text-sm mb-4">
                      You haven't created any categories or none match your
                      search.
                    </p>
                    {!search && (
                      <Link
                        href="/dashboard/categories/new"
                        className="text-blue-600 font-bold text-sm hover:underline"
                      >
                        Create your first category
                      </Link>
                    )}
                  </td>
                </tr>
              ) : (
                categories.map((category) => (
                  <tr
                    key={category._id}
                    className="hover:bg-gray-50/80 transition-colors group"
                  >
                    <td className="px-6 py-4">
                      {category.image?.secure_url ? (
                        <div className="w-12 h-12 rounded-lg border border-gray-200 bg-white p-1 overflow-hidden">
                          <img
                            src={getMerchantCategoryThumbnailUrl(category.image.secure_url)} loading="lazy" decoding="async"
                            alt={category.name}
                            className="w-full h-full object-cover rounded mix-blend-multiply"
                          />
                        </div>
                      ) : (
                        <div className="w-12 h-12 rounded-lg bg-gray-50 border border-gray-200 flex items-center justify-center text-gray-400">
                          <ListTree className="w-6 h-6" />
                        </div>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-bold text-gray-900 text-sm">
                        {category.name}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold whitespace-nowrap ${
                          category.status === "DRAFT"
                            ? "bg-amber-50 text-amber-800 border border-amber-200"
                            : category.status === "INACTIVE"
                              ? "bg-rose-50 text-rose-800 border border-rose-200"
                              : "bg-emerald-50 text-emerald-700 border border-emerald-200"
                        }`}
                      >
                        {category.status === "DRAFT"
                          ? "Draft"
                          : category.status === "INACTIVE"
                            ? "Inactive"
                            : "Active"}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-600">
                        {category.productCount || 0} Products
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm font-medium text-gray-900">
                        {new Date(category.createdAt).toLocaleDateString(
                          "en-GB",
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-center">
                      <div className="inline-flex items-center rounded-lg border border-gray-200 bg-white divide-x divide-gray-200 overflow-hidden shadow-xs">
                        <Link
                          href={`/dashboard/categories/${category._id}/edit`}
                          className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-gray-900 hover:bg-gray-100 transition-colors tooltip"
                          title="Edit Category"
                        >
                          <Edit className="w-4 h-4" />
                        </Link>
                        <button
                          onClick={() => setDeleteCategory(category)}
                          className="w-9 h-9 flex items-center justify-center text-gray-500 hover:text-red-600 hover:bg-red-50/80 transition-colors tooltip cursor-pointer"
                          title="Delete Category"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {!loading && categories.length > 0 && (
          <div className="px-6 py-4 border-t border-gray-200 bg-gray-50 flex flex-col md:flex-row items-center justify-between gap-4 shrink-0 mt-auto">
            <div className="text-sm text-gray-500 font-medium whitespace-nowrap">
              Showing{" "}
              <span className="font-bold text-gray-900">
                {(page - 1) * limit + 1}
              </span>{" "}
              to{" "}
              <span className="font-bold text-gray-900">
                {Math.min(page * limit, totalRecords)}
              </span>{" "}
              of <span className="font-bold text-gray-900">{totalRecords}</span>{" "}
              results
            </div>
            <div className="flex gap-1.5 overflow-x-auto pb-1 max-w-full">
              <button
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>

              {[...Array(totalPages)].map((_, i) => {
                if (totalPages > 10) {
                  if (
                    i !== 0 &&
                    i !== totalPages - 1 &&
                    (i < page - 3 || i > page + 1)
                  ) {
                    if (i === page - 4 || i === page + 2)
                      return (
                        <span key={i} className="px-1 flex items-end">
                          ...
                        </span>
                      );
                    return null;
                  }
                }

                return (
                  <button
                    key={i}
                    onClick={() => setPage(i + 1)}
                    className={`w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border text-sm font-semibold transition-colors ${
                      page === i + 1
                        ? "bg-blue-600 border-blue-600 text-white shadow-sm"
                        : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                    }`}
                  >
                    {i + 1}
                  </button>
                );
              })}

              <button
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                className="w-8 h-8 shrink-0 flex items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Delete Category Modal */}
      {deleteCategory && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4 font-sans">
          <div className="bg-white rounded-2xl w-full max-w-sm overflow-hidden shadow-2xl text-center">
            <div className="p-8">
              <div className="w-16 h-16 bg-red-50 text-red-500 rounded-full flex items-center justify-center mx-auto mb-5">
                <Trash2 className="w-8 h-8" />
              </div>
              <h2 className="text-xl font-bold text-gray-900 mb-2">
                Delete Category?
              </h2>
              <p className="text-sm text-gray-500">
                Are you sure you want to delete{" "}
                <span className="font-bold text-gray-700">
                  {deleteCategory.name}
                </span>
                ? This action cannot be undone.
              </p>
            </div>
            <div className="p-5 border-t border-gray-100 bg-gray-50 flex gap-3">
              <button
                onClick={() => setDeleteCategory(null)}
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
