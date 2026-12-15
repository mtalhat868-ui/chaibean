import { useState } from "react";
import {
  Package,
  Plus,
  Edit2,
  Trash2,
  CheckCircle,
  XCircle,
  Search,
  RefreshCw,
  Upload,
  AlertCircle,
  Download,
} from "lucide-react";
import {
  getProducts,
  createProduct,
  updateProduct,
  toggleProductAvailability,
  deleteProduct,
  uploadAdminImage,
  deleteAdminImage,
} from "./api";
import { useAdminCachedQuery, useAdminData } from "./adminDataHooks";
import { exportToCsv } from "../lib/exportCsv";
import { showToast } from "../lib/toast";
import { handleImageFallback, getFallbackImage } from "../lib/imagePlaceholders";
import { resolveMediaUrl } from "../lib/mediaUrl";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Modal from "../components/ui/Modal";
import Select from "../components/ui/Select";

const CATEGORIES = ["Coffee", "Chai", "Cold Drinks", "Snacks"];
const CATEGORY_OPTIONS = CATEGORIES.map((c) => ({ value: c, label: c }));

const CURATED_SAMPLE_IMAGES = [
  { name: "Espresso", url: "https://images.unsplash.com/photo-1510591509098-f4fdc6d0ff04?auto=format&fit=crop&w=800&q=80" },
  { name: "Cappuccino", url: "https://images.unsplash.com/photo-1534778101976-62847782c213?auto=format&fit=crop&w=800&q=80" },
  { name: "Caramel Latte", url: "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?auto=format&fit=crop&w=800&q=80" },
  { name: "Iced Americano", url: "https://images.unsplash.com/photo-1517701604599-bb29b565090c?auto=format&fit=crop&w=800&q=80" },
  { name: "Doodh Patti", url: "https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80" },
  { name: "Kadak Chai", url: "https://images.unsplash.com/photo-1561336313-0bd5e0b27ec8?auto=format&fit=crop&w=800&q=80" },
  { name: "Kashmiri Chai", url: "https://images.unsplash.com/photo-1544787219-7f47ccb76574?auto=format&fit=crop&w=800&q=80" },
  { name: "Masala Chai", url: "https://images.unsplash.com/photo-1597481499750-3e6b22637e12?auto=format&fit=crop&w=800&q=80" },
  { name: "Mint Mojito", url: "https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?auto=format&fit=crop&w=800&q=80" },
  { name: "Cold Coffee", url: "https://images.unsplash.com/photo-1572490122747-3968b75cc699?auto=format&fit=crop&w=800&q=80" },
  { name: "Chicken Sandwich", url: "https://images.unsplash.com/photo-1528735602780-2552fd46c7af?auto=format&fit=crop&w=800&q=80" },
  { name: "Samosa Plate", url: "https://images.unsplash.com/photo-1601050690597-df0568f70950?auto=format&fit=crop&w=800&q=80" },
];

const PRODUCT_IMAGE_FALLBACKS = Object.fromEntries(
  CURATED_SAMPLE_IMAGES.map((item) => [item.name.toLowerCase(), item.url])
);

const SWAPPED_IMAGE_URLS = new Set([
  "https://images.unsplash.com/photo-1555507036-ab1f4038808a?auto=format&fit=crop&w=800&q=80",
  "https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80",
]);

function getDisplayProductImage(prod) {
  const byName = PRODUCT_IMAGE_FALLBACKS[(prod?.name || "").toLowerCase().trim()];
  if (prod?.image && typeof prod.image === "string" && prod.image.trim()) {
    const trimmed = prod.image.trim();
    if (byName && SWAPPED_IMAGE_URLS.has(trimmed)) {
      return byName;
    }
    return resolveMediaUrl(trimmed);
  }
  if (byName) return byName;
  return getFallbackImage(`${prod?.name || ""} ${prod?.category || ""}`);
}

export default function ProductsPage() {
  const dataCtx = useAdminData();
  const {
    data: productsData,
    loading,
    refreshing,
    error,
    refetch,
  } = useAdminCachedQuery("products:all", getProducts);

  const products = productsData?.items || [];
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Modal State: "add" | "edit" | null
  const [modalMode, setModalMode] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [formName, setFormName] = useState("");
  const [formCategory, setFormCategory] = useState("Coffee");
  const [formPrice, setFormPrice] = useState("");
  const [formDescription, setFormDescription] = useState("");
  const [formImage, setFormImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [formAvailable, setFormAvailable] = useState(true);
  const [formBusy, setFormBusy] = useState(false);
  const [formError, setFormError] = useState("");

  // Delete modal
  const [deletingId, setDeletingId] = useState(null);

  function loadProducts() {
    refetch({ silent: true }).catch(() => {});
  }

  function openAddModal() {
    setEditingProduct(null);
    setFormName("");
    setFormCategory("Coffee");
    setFormPrice("");
    setFormDescription("");
    setFormImage("");
    setFormAvailable(true);
    setFormError("");
    setModalMode("add");
  }

  function openEditModal(prod) {
    setEditingProduct(prod);
    setFormName(prod.name || "");
    setFormCategory(prod.category || "Coffee");
    setFormPrice(String(prod.price || ""));
    setFormDescription(prod.description || "");
    setFormImage(prod.image || "");
    setFormAvailable(prod.isAvailable !== false);
    setFormError("");
    setModalMode("edit");
  }

  async function handleToggleAvailability(prod) {
    const currentAvailable = prod.isAvailable !== false;
    const nextState = !currentAvailable;
    try {
      await toggleProductAvailability(prod._id, nextState);
      dataCtx?.invalidateCache("products");
      loadProducts();
      showToast(
        `"${prod.name}" marked as ${nextState ? "available" : "sold out"}.`,
        "success"
      );
    } catch (err) {
      showToast(err.message || "Could not toggle availability.", "error");
    }
  }

  async function handleFormSubmit(e) {
    e.preventDefault();
    if (!formName.trim()) {
      setFormError("Product name is required.");
      return;
    }
    const priceNum = Number(formPrice);
    if (isNaN(priceNum) || priceNum <= 0) {
      setFormError("Please enter a valid price in PKR.");
      return;
    }

    const trimmedImg = formImage.trim();
    if (trimmedImg && !trimmedImg.startsWith("/uploads/") && !trimmedImg.startsWith("/images/")) {
      try {
        const parsedUrl = new URL(trimmedImg);
        if (!["images.unsplash.com", "res.cloudinary.com"].includes(parsedUrl.hostname)) {
          setFormError("Image URL host is not allowed by CSP. Please upload an image or use images.unsplash.com / res.cloudinary.com.");
          return;
        }
      } catch {
        setFormError("Please enter a valid image URL or upload a photo.");
        return;
      }
    }

    setFormBusy(true);
    setFormError("");

    const payload = {
      name: formName.trim(),
      category: formCategory,
      price: priceNum,
      description: formDescription.trim(),
      image: trimmedImg || "",
      isAvailable: formAvailable,
    };

    try {
      if (modalMode === "add") {
        await createProduct(payload);
        showToast(`Created product "${payload.name}".`, "success");
      } else if (modalMode === "edit" && editingProduct) {
        await updateProduct(editingProduct._id, payload);
        showToast(`Updated product "${payload.name}".`, "success");
      }
      dataCtx?.invalidateCache("products");
      setModalMode(null);
      loadProducts();
    } catch (err) {
      setFormError(err.message || "Failed to save product.");
    } finally {
      setFormBusy(false);
    }
  }

  async function handleDeleteConfirm(id) {
    try {
      await deleteProduct(id);
      showToast("Product deleted successfully.", "success");
      dataCtx?.invalidateCache("products");
      setDeletingId(null);
      loadProducts();
    } catch (err) {
      showToast(err.message || "Could not delete product.", "error");
    }
  }

  function handleExportCsv() {
    const columns = [
      { key: "name", label: "Product Name" },
      { key: "category", label: "Category" },
      { key: "price", label: "Price (Rs)" },
      { key: "description", label: "Description" },
      {
        key: (p) => (p.isAvailable !== false ? "Available" : "Unavailable"),
        label: "Availability",
      },
    ];
    exportToCsv("chaibean_menu_products", filteredProducts, columns);
  }

  // Upload product image via FormData to /api/admin/uploads (Cloudinary in prod, local disk in dev)
  async function handleImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setFormError("Only JPEG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError("Image file size must not exceed 2MB.");
      return;
    }

    setFormError("");
    setUploadingImage(true);
    try {
      const result = await uploadAdminImage(file, "products");
      setFormImage(result.url);
      showToast("Product image uploaded.", "success");
    } catch (err) {
      setFormError(err.message || "Failed to upload product image.");
    } finally {
      setUploadingImage(false);
    }
  }

  async function handleRemoveProductImage() {
    const currentUrl = formImage;
    setFormImage("");
    if (currentUrl && (currentUrl.startsWith("/uploads/") || currentUrl.includes("res.cloudinary.com"))) {
      deleteAdminImage({ url: currentUrl }).catch(() => {});
    }
  }

  const filteredProducts = products.filter((p) => {
    const matchesCat = categoryFilter === "All" || p.category.toLowerCase() === categoryFilter.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchesSearch =
      !q ||
      p.name.toLowerCase().includes(q) ||
      p.category.toLowerCase().includes(q) ||
      (p.description || "").toLowerCase().includes(q);
    return matchesCat && matchesSearch;
  });

  if (loading) {
    return (
      <div className="flex min-h-[50vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-amber-700/15 text-[#c4956a]">
          <Package className="h-7 w-7 animate-pulse" />
        </div>
        <p className="font-display text-base text-stone-900 dark:text-[#f5f0e8]">Loading boutique products…</p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {error && (
        <div className="flex items-center gap-2.5 rounded-2xl border border-red-300 bg-red-50 p-4 text-xs text-red-800 dark:border-red-500/30 dark:bg-red-950/20 dark:text-red-300">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600 dark:text-red-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Top Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-amber-700 dark:bg-[#c4956a]" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
              Artisanal Catalogue & Live Inventory
            </p>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            Menu Products Management
          </h1>
          <p className="mt-1 text-xs text-stone-600 dark:text-[#ede8df]/65 leading-relaxed">
            Curate craft coffees, signature chais, live pricing, stock availability, and verified menu imagery.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={filteredProducts.length === 0}
            aria-label="Export products to CSV"
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-1.5 rounded-full border border-amber-900/15 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-[#ede8df] hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-stone-100 disabled:text-stone-400 dark:disabled:bg-white/5 dark:disabled:text-stone-500 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Export products to CSV"
          >
            <Download className="h-4 w-4 text-amber-700 dark:text-[#c4956a]" />
            <span className="hidden sm:inline">Export CSV</span>
          </button>

          <button
            type="button"
            onClick={openAddModal}
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-full bg-linear-to-r from-amber-800 to-amber-950 dark:from-[#c4956a] dark:to-[#b88655] text-white dark:text-[#0d0906] px-5 py-2 text-xs font-bold shadow-lg hover:brightness-110 transition active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          >
            <Plus className="h-4 w-4" />
            <span>Add New Product</span>
          </button>

          <button
            type="button"
            onClick={loadProducts}
            disabled={refreshing}
            aria-label="Refresh Products"
            className="flex min-h-[44px] sm:min-h-0 sm:h-10 sm:w-10 items-center justify-center gap-1.5 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-3.5 sm:px-0 text-xs font-semibold text-stone-800 dark:text-[#ede8df] backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:opacity-50 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Refresh Products"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin text-amber-800 dark:text-[#c4956a]" : ""}`} />
            <span className="sm:hidden">Refresh</span>
          </button>
        </div>
      </div>

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-4 backdrop-blur-xl shadow-sm">
        {/* Category Tabs */}
        <div className="relative sm:static">
          <div className="admin-scroll flex flex-nowrap sm:flex-wrap items-center gap-2 overflow-x-auto sm:overflow-visible snap-x snap-mandatory pr-6 sm:pr-0">
            {["All", ...CATEGORIES].map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategoryFilter(cat)}
                className={`min-h-[44px] sm:min-h-[36px] shrink-0 snap-start whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-semibold transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                  categoryFilter === cat
                    ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
                    : "text-stone-600 dark:text-[#ede8df]/80 hover:bg-amber-900/5 dark:hover:bg-white/5 hover:text-stone-900 dark:hover:text-[#f5f0e8]"
                }`}
              >
                {cat}
              </button>
            ))}
          </div>
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-linear-to-l from-white/95 dark:from-[#16100b]/95 to-transparent sm:hidden" />
        </div>

        {/* Search Input */}
        <div className="relative max-w-xs w-full">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 sm:h-3.5 sm:w-3.5 text-stone-400 dark:text-[#ede8df]/60" />
          <input
            type="text"
            placeholder="Search products…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            aria-label="Search products"
            className="min-h-[48px] sm:min-h-0 w-full rounded-full border border-black/15 dark:border-white/15 bg-white dark:bg-[#0e0a07] py-2 pl-10 sm:pl-9 pr-3 text-base sm:text-xs text-stone-900 dark:text-[#fcf9f5] placeholder:text-stone-500 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          />
        </div>
      </div>

      {/* Product Cards Grid */}
      {filteredProducts.length === 0 ? (
        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-6 py-8 sm:p-12 text-center text-stone-600 dark:text-[#ede8df]/80 text-sm sm:text-xs shadow-sm">
          <Package className="mx-auto h-8 w-8 text-amber-700 dark:text-[#c4956a] mb-2" />
          <p className="font-semibold text-stone-800 dark:text-[#f5f0e8]">No products found matching your search.</p>
          <p className="mt-1 text-xs opacity-80">Try another category or clear your search filter.</p>
        </div>
      ) : (
        <div className="grid gap-3.5 sm:gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {filteredProducts.map((prod) => {
            const isAvailable = prod.isAvailable !== false;
            const imgAlt = `${prod.name} (${prod.category})`;
            return (
            <div
              key={prod._id}
              className="group relative flex flex-col justify-between overflow-hidden rounded-2xl sm:rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 backdrop-blur-xl shadow-sm transition-all duration-300 sm:hover:-translate-y-1 sm:hover:shadow-xl"
            >
              {/* Mobile Compact Horizontal Card (< 640px) */}
              <div className="flex sm:hidden items-center gap-3.5 p-3.5">
                <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded-2xl bg-black/10">
                  <img
                    src={getDisplayProductImage(prod)}
                    alt={imgAlt}
                    width={80}
                    height={80}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImageFallback(e, `${prod.name} ${prod.category}`)}
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="font-display text-base font-bold text-stone-900 dark:text-[#f5f0e8] truncate">
                      {prod.name}
                    </h3>
                    <span className="shrink-0 font-bold text-xs text-amber-800 dark:text-[#c4956a]">
                      Rs {prod.price}
                    </span>
                  </div>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(prod)}
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold border ${
                        isAvailable
                          ? "bg-emerald-600/15 text-emerald-800 border-emerald-600/25 dark:text-emerald-300"
                          : "bg-red-600/15 text-red-800 border-red-600/25 dark:text-red-300"
                      }`}
                    >
                      {isAvailable ? "Available" : "Sold Out"}
                    </button>
                    <span className="text-[11px] font-medium text-stone-600 dark:text-[#ede8df]/70">
                      {prod.category}
                    </span>
                  </div>

                  <div className="mt-2.5 flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => openEditModal(prod)}
                      className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-amber-800/10 px-3 text-xs font-bold text-amber-900 dark:bg-[#c4956a]/15 dark:text-[#c4956a]"
                    >
                      <Edit2 className="h-3.5 w-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeletingId(prod._id)}
                      aria-label={`Delete ${prod.name}`}
                      className="inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-red-500/25 bg-red-500/10 text-red-700 dark:text-red-400"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>

              {/* Desktop / Tablet Vertical Card (>= 640px) */}
              <div className="hidden sm:block">
                {/* Product Image Container */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-black/10">
                  <img
                    src={getDisplayProductImage(prod)}
                    alt={imgAlt}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    onError={(e) => handleImageFallback(e, `${prod.name} ${prod.category}`)}
                    className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
                  />

                  <div className="absolute inset-0 bg-linear-to-t from-black/60 via-transparent to-black/30 pointer-events-none" />

                  <div className="absolute right-3 top-3 rounded-full bg-stone-900/90 dark:bg-black/90 text-white px-3 py-1 text-xs font-bold shadow-md border border-white/15">
                    Rs {prod.price}
                  </div>

                  <div className="absolute left-3 top-3">
                    <button
                      type="button"
                      onClick={() => handleToggleAvailability(prod)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-bold backdrop-blur-md transition shadow-md border outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                        isAvailable
                          ? "bg-emerald-600/90 text-white border-emerald-400/30 hover:bg-emerald-600"
                          : "bg-red-600/90 text-white border-red-400/30 hover:bg-red-600"
                      }`}
                      title="Click to toggle availability"
                    >
                      {isAvailable ? (
                        <>
                          <CheckCircle className="h-3 w-3" />
                          <span>Available</span>
                        </>
                      ) : (
                        <>
                          <XCircle className="h-3 w-3" />
                          <span>Sold Out</span>
                        </>
                      )}
                    </button>
                  </div>

                  {prod.discountPercentage > 0 && (
                    <div className="absolute left-3 bottom-3 rounded-full bg-red-600/95 text-white px-2.5 py-0.5 text-xs font-bold shadow-md border border-white/20 animate-pulse">
                      {prod.discountPercentage}% OFF
                    </div>
                  )}
                </div>

                {/* Product Info */}
                <div className="p-5">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-display text-lg font-bold text-stone-900 dark:text-[#f5f0e8] truncate">
                      {prod.name}
                    </h3>
                    <span className="rounded-lg bg-amber-900/5 dark:bg-white/5 border border-amber-900/10 dark:border-white/10 px-2 py-0.5 text-xs font-semibold text-stone-700 dark:text-[#ede8df]/80 shrink-0">
                      {prod.category}
                    </span>
                  </div>

                  <p className="mt-2 text-xs text-stone-600 dark:text-[#ede8df]/65 line-clamp-2 leading-relaxed">
                    {prod.description || "Authentic handcrafted boutique café offering."}
                  </p>
                </div>
              </div>

              {/* Actions Footer (Desktop) */}
              <div className="hidden sm:block px-5 pb-5 pt-2">
                <div className="flex items-center justify-between border-t border-amber-900/10 dark:border-white/10 pt-3">
                  <button
                    type="button"
                    onClick={() => openEditModal(prod)}
                    className="flex items-center gap-1.5 text-xs font-bold text-amber-800 dark:text-[#c4956a] hover:underline outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] rounded-md px-1 py-0.5"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                    <span>Edit Item</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingId(prod._id)}
                    className="flex items-center gap-1.5 text-xs font-bold text-red-700 dark:text-red-400 hover:underline outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] rounded-md px-1 py-0.5"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT PRODUCT MODAL */}
      <Modal
        isOpen={Boolean(modalMode)}
        onClose={() => !formBusy && setModalMode(null)}
        title={modalMode === "add" ? "Add New Product" : "Edit Product"}
        description="Menu Form"
        maxWidth="max-w-lg"
      >
        <form onSubmit={handleFormSubmit} className="space-y-4 text-xs">
          {/* Name */}
          <div>
            <label htmlFor="product-name" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
              Product Name
            </label>
            <input
              id="product-name"
              type="text"
              value={formName}
              onChange={(e) => setFormName(e.target.value)}
              placeholder="e.g. Caramel Latte"
              className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-stone-900 dark:text-[#f5f0e8] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            />
          </div>

          {/* Category & Price */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">Category</label>
              <Select
                value={formCategory}
                onChange={setFormCategory}
                options={CATEGORY_OPTIONS}
                aria-label="Product Category"
              />
            </div>
            <div>
              <label htmlFor="product-price" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
                Price (PKR)
              </label>
              <input
                id="product-price"
                type="number"
                value={formPrice}
                onChange={(e) => setFormPrice(e.target.value)}
                placeholder="e.g. 550"
                className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-stone-900 dark:text-[#f5f0e8] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
              />
            </div>
          </div>

          {/* Description */}
          <div>
            <label htmlFor="product-desc" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
              Description
            </label>
            <textarea
              id="product-desc"
              rows={3}
              value={formDescription}
              onChange={(e) => setFormDescription(e.target.value)}
              placeholder="Describe flavor notes, artisan extraction, ingredients…"
              className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-stone-900 dark:text-[#f5f0e8] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            />
          </div>

          {/* Image Selection / Upload (Upload Primary) */}
          <div>
            <label htmlFor="product-image" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
              Product Photo (Upload Recommended)
            </label>
            <p className="text-xs text-stone-500 dark:text-[#ede8df]/60 mb-2">
              Upload a PNG/JPEG/WebP photo (stored on Cloudinary) or paste an allowed URL (<code>images.unsplash.com</code> / <code>res.cloudinary.com</code>).
            </p>
            <input
              id="product-image"
              type="url"
              value={formImage}
              onChange={(e) => setFormImage(e.target.value)}
              placeholder="Or paste images.unsplash.com / res.cloudinary.com URL"
              className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-stone-900 dark:text-[#f5f0e8] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            />

            {/* Curated Authentic Photo Picker */}
            <div className="mt-2">
              <p className="text-xs font-semibold text-stone-600 dark:text-[#ede8df]/65 mb-1.5">
                Or select from verified ChaiBean café images:
              </p>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {CURATED_SAMPLE_IMAGES.map((img) => (
                  <button
                    key={img.name}
                    type="button"
                    aria-label={`Select ${img.name} image`}
                    onClick={() => setFormImage(img.url)}
                    className={`relative aspect-square w-full rounded-xl overflow-hidden border-2 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                      formImage === img.url ? "border-amber-700 dark:border-[#c4956a] ring-2 ring-amber-600/30" : "border-transparent opacity-75 hover:opacity-100"
                    }`}
                  >
                    <img
                      src={img.url}
                      alt={img.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      onError={(e) => handleImageFallback(e, img.name)}
                      className="h-full w-full object-cover"
                    />
                  </button>
                ))}
              </div>
            </div>

            {/* Upload, preview, replace & delete */}
            <div className="mt-2.5 flex flex-wrap items-center gap-3">
              {formImage && (
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-amber-900/15 dark:border-white/15 bg-stone-100 dark:bg-white/5">
                  <img
                    src={resolveMediaUrl(formImage)}
                    alt="Product preview"
                    onError={(e) => handleImageFallback(e, formName || "Product")}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <label className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-black/10 dark:border-white/10 px-3.5 py-1.5 cursor-pointer hover:bg-amber-900/5 dark:hover:bg-white/5 text-xs font-semibold text-stone-800 dark:text-[#ede8df] transition">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingImage ? "Uploading…" : formImage ? "Replace Image" : "Upload from Device"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingImage}
                  onChange={handleImageUpload}
                  className="hidden"
                />
              </label>
              {formImage && (
                <button
                  type="button"
                  onClick={handleRemoveProductImage}
                  className="min-h-[36px] rounded-full border border-red-500/25 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {/* Availability Toggle in Form */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-stone-50 dark:bg-white/[0.03] p-3">
            <div>
              <span className="font-bold text-stone-900 dark:text-[#f5f0e8]">Product Availability</span>
              <p className="text-xs text-stone-600 dark:text-[#ede8df]/65">
                When off, customers see "Sold Out" on the public menu.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setFormAvailable((prev) => !prev)}
              className={`min-h-[36px] shrink-0 rounded-full px-3 py-1 font-bold text-xs transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
                formAvailable ? "bg-emerald-600 text-white" : "bg-red-600 text-white"
              }`}
            >
              {formAvailable ? "In Stock (Available)" : "Out of Stock (Hidden)"}
            </button>
          </div>

          {formError && (
            <p className="text-xs text-red-700 dark:text-red-400 font-semibold">{formError}</p>
          )}

          <div className="pt-3 flex items-center justify-end gap-3 border-t border-amber-900/10 dark:border-white/10">
            <button
              type="button"
              disabled={formBusy}
              onClick={() => setModalMode(null)}
              className="min-h-[40px] rounded-full border border-black/10 dark:border-white/10 bg-stone-100 dark:bg-white/5 px-4 py-2 font-semibold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={formBusy}
              className="min-h-[40px] rounded-full bg-linear-to-r from-amber-800 to-amber-950 dark:from-[#c4956a] dark:to-[#b88655] text-white dark:text-[#0d0906] px-5 py-2 font-bold shadow-md hover:brightness-110 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            >
              {formBusy ? "Saving…" : modalMode === "add" ? "Create Product" : "Save Changes"}
            </button>
          </div>
        </form>
      </Modal>

      {/* DELETE CONFIRMATION DIALOG */}
      <ConfirmDialog
        isOpen={Boolean(deletingId)}
        onClose={() => setDeletingId(null)}
        onConfirm={() => handleDeleteConfirm(deletingId)}
        title="Delete Product"
        message="This item will be permanently removed from MongoDB and will no longer appear on the customer-facing ChaiBean website. Old orders will retain a historical snapshot."
        confirmLabel="Confirm Delete"
        variant="danger"
      />
    </div>
  );
}
