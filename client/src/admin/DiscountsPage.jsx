import { useState } from "react";
import {
  Percent,
  Plus,
  RefreshCw,
  AlertCircle,
  Download,
  Upload,
  Edit2,
} from "lucide-react";
import {
  getDiscounts,
  createDiscount,
  updateDiscount,
  revokeDiscount,
  getProducts,
  uploadAdminImage,
  deleteAdminImage,
} from "./api";
import { useAdminCachedQuery, useAdminData } from "./adminDataHooks";
import { exportToCsv } from "../lib/exportCsv";
import { showToast } from "../lib/toast";
import { handleImageFallback } from "../lib/imagePlaceholders";
import { resolveMediaUrl } from "../lib/mediaUrl";
import ConfirmDialog from "../components/ui/ConfirmDialog";
import Modal from "../components/ui/Modal";
import Select from "../components/ui/Select";
import DatePicker from "../components/DatePicker";

function getInitialDates() {
  const start = new Date();
  const end = new Date();
  end.setDate(end.getDate() + 7);
  return {
    start: start.toISOString().slice(0, 10),
    end: end.toISOString().slice(0, 10),
  };
}
const initialDates = getInitialDates();

export default function DiscountsPage() {
  const dataCtx = useAdminData();
  const {
    data: discountsBundle,
    loading,
    refreshing,
    error,
    refetch,
  } = useAdminCachedQuery("discounts:all", async () => {
    const [discRes, prodRes] = await Promise.all([getDiscounts(), getProducts()]);
    return {
      discounts: discRes.discounts || [],
      products: prodRes.items || [],
    };
  });

  const discounts = discountsBundle?.discounts || [];
  const products = discountsBundle?.products || [];
  const [tab, setTab] = useState("all"); // "all" | "active" | "history"

  // Revoke state
  const [discountToRevoke, setDiscountToRevoke] = useState(null);
  const [revoking, setRevoking] = useState(false);

  // Modal
  const [modalOpen, setModalOpen] = useState(false);
  const [editingDiscount, setEditingDiscount] = useState(null);
  const [selectedProductId, setSelectedProductId] = useState("");
  const [discountPct, setDiscountPct] = useState(15);
  const [startDate, setStartDate] = useState(initialDates.start);
  const [endDate, setEndDate] = useState(initialDates.end);
  const [note, setNote] = useState("");
  const [promoImage, setPromoImage] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState("");

  function loadData() {
    refetch({ silent: true }).catch(() => {});
  }

  function openCreateModal() {
    setEditingDiscount(null);
    setSelectedProductId(products[0]?._id || "");
    setDiscountPct(15);
    setStartDate(initialDates.start);
    setEndDate(initialDates.end);
    setNote("");
    setPromoImage("");
    setFormError("");
    setModalOpen(true);
  }

  function openEditModal(disc) {
    setEditingDiscount(disc);
    setSelectedProductId(disc.menuItemId || "");
    setDiscountPct(disc.discountPercentage || 15);
    setStartDate(disc.startDate ? new Date(disc.startDate).toISOString().slice(0, 10) : initialDates.start);
    setEndDate(disc.endDate ? new Date(disc.endDate).toISOString().slice(0, 10) : initialDates.end);
    setNote(disc.note || "");
    setPromoImage(disc.image || "");
    setFormError("");
    setModalOpen(true);
  }

  const selectedProduct = products.find((p) => p._id === selectedProductId);
  const calculatedOriginalPrice = selectedProduct ? Number(selectedProduct.price) : 0;
  const calculatedDiscountedPrice = Math.round(
    calculatedOriginalPrice * (1 - Number(discountPct) / 100)
  );

  async function handleCreateDiscount(e) {
    e.preventDefault();
    if (!selectedProductId) {
      setFormError("Please select a product.");
      return;
    }
    const pct = Number(discountPct);
    if (isNaN(pct) || pct < 1 || pct > 90) {
      setFormError("Discount percentage must be between 1% and 90%.");
      return;
    }
    if (!startDate || !endDate) {
      setFormError("Please select valid start and end dates.");
      return;
    }
    if (new Date(endDate) <= new Date(startDate)) {
      setFormError("Expiry date must be after start date.");
      return;
    }

    setSaving(true);
    setFormError("");
    try {
      if (editingDiscount) {
        await updateDiscount(editingDiscount._id, {
          discountPercentage: pct,
          startDate: new Date(startDate).toISOString(),
          endDate: new Date(endDate).toISOString(),
          note: note.trim(),
          image: promoImage.trim(),
        });
        showToast(`Updated discount on "${editingDiscount.productName}".`, "success");
      } else {
        await createDiscount({
          menuItemId: selectedProductId,
          discountPercentage: pct,
          startDate: new Date(startDate).toISOString(),
          endDate: new Date(endDate).toISOString(),
          note: note.trim(),
          image: promoImage.trim(),
          createdBy: "Owner",
        });
        showToast(`Applied ${pct}% discount on "${selectedProduct?.name || "Product"}".`, "success");
      }
      dataCtx?.invalidateCache("discounts");
      dataCtx?.invalidateCache("products");
      setModalOpen(false);
      setEditingDiscount(null);
      setPromoImage("");
      setNote("");
      loadData();
    } catch (err) {
      setFormError(err.message || "Failed to save discount.");
    } finally {
      setSaving(false);
    }
  }

  async function confirmRevokeDiscount() {
    if (!discountToRevoke) return;
    setRevoking(true);
    try {
      await revokeDiscount(discountToRevoke._id);
      showToast(`Discount on "${discountToRevoke.productName}" revoked.`, "success");
      dataCtx?.invalidateCache("discounts");
      dataCtx?.invalidateCache("products");
      setDiscountToRevoke(null);
      loadData();
    } catch (err) {
      showToast(err.message || "Could not revoke discount.", "error");
    } finally {
      setRevoking(false);
    }
  }

  async function handlePromoImageUpload(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const allowedTypes = ["image/jpeg", "image/png", "image/webp"];
    if (!allowedTypes.includes(file.type)) {
      setFormError("Only JPEG, PNG, and WebP images are allowed.");
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFormError("Promo image size must not exceed 2MB.");
      return;
    }

    setFormError("");
    setUploadingImage(true);
    try {
      const result = await uploadAdminImage(file, "discounts");
      setPromoImage(result.url);
      showToast("Promo image uploaded.", "success");
    } catch (err) {
      setFormError(err.message || "Failed to upload promo image.");
    } finally {
      setUploadingImage(false);
    }
  }

  function handleRemovePromoImage() {
    const currentUrl = promoImage;
    setPromoImage("");
    if (currentUrl && (currentUrl.startsWith("/uploads/") || currentUrl.includes("res.cloudinary.com"))) {
      deleteAdminImage({ url: currentUrl }).catch(() => {});
    }
  }

  function handleExportCsv() {
    const columns = [
      { key: "productName", label: "Product Name" },
      { key: "discountPercentage", label: "Discount %" },
      { key: "originalPrice", label: "Original Price (Rs)" },
      { key: "discountedPrice", label: "Discounted Price (Rs)" },
      {
        key: (d) => (d.startDate ? new Date(d.startDate).toLocaleDateString() : ""),
        label: "Start Date",
      },
      {
        key: (d) => (d.endDate ? new Date(d.endDate).toLocaleDateString() : ""),
        label: "End Date",
      },
      { key: "status", label: "Status" },
      { key: "note", label: "Note" },
      { key: "createdBy", label: "Created By" },
    ];
    exportToCsv("chaibean_discounts", displayList, columns);
  }

  const activeDiscounts = discounts.filter((d) => d.status === "active");
  const historicalDiscounts = discounts.filter((d) => d.status !== "active");
  const displayList =
    tab === "active" ? activeDiscounts : tab === "history" ? historicalDiscounts : discounts;

  if (loading) {
    return (
      <div className="flex min-h-[60vh] flex-col items-center justify-center space-y-4">
        <div className="flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-700/15 text-[#c4956a] animate-pulse">
          <Percent className="h-8 w-8" />
        </div>
        <p className="font-display text-xl font-bold">Auditing Promotional Discounts…</p>
        <p className="text-xs opacity-60">Synchronizing active offers with public café menu</p>
      </div>
    );
  }

  if (error && !discounts.length) {
    return (
      <div className="rounded-3xl border border-red-300 bg-red-50 p-8 text-center dark:border-red-500/20 dark:bg-red-950/20 backdrop-blur-xl">
        <AlertCircle className="mx-auto h-10 w-10 text-red-600 dark:text-red-400" />
        <h3 className="mt-3 font-display text-xl font-bold text-red-800 dark:text-red-300">Discount System Error</h3>
        <p className="mt-2 text-xs text-red-700 dark:text-red-200/80">{error}</p>
        <button
          type="button"
          onClick={loadData}
          className="mt-5 min-h-[40px] rounded-full bg-linear-to-r from-amber-800 to-amber-950 dark:from-[#c4956a] dark:to-[#b88655] px-6 py-2.5 text-xs font-bold text-white dark:text-[#0d0906] shadow-md hover:brightness-110 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
        >
          Try Again
        </button>
      </div>
    );
  }

  const productOptions = products.map((p) => ({
    value: p._id,
    label: `${p.name} (Current: Rs ${p.price})`,
  }));

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2">
            <span className="flex h-2.5 w-2.5 rounded-full bg-amber-700 dark:bg-[#c4956a]" />
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
              Promotions & Pricing Strategy
            </p>
          </div>
          <h1 className="mt-1 font-display text-3xl sm:text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            Discounts Management
          </h1>
          <p className="mt-1 text-xs text-stone-600 dark:text-[#ede8df]/65 leading-relaxed">
            Apply percentage promotional discounts to café offerings, schedule automated date expirations, and maintain immutable monthly audit records.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={handleExportCsv}
            disabled={displayList.length === 0}
            aria-label="Export discounts to CSV"
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-1.5 rounded-full border border-amber-900/15 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-4 py-2 text-xs font-semibold text-stone-800 dark:text-[#ede8df] hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:cursor-not-allowed disabled:opacity-45 disabled:bg-stone-100 disabled:text-stone-400 dark:disabled:bg-white/5 dark:disabled:text-stone-500 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Export discounts to CSV"
          >
            <Download className="h-4 w-4 text-amber-700 dark:text-[#c4956a]" />
            <span>Export CSV</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="flex min-h-[44px] sm:min-h-[40px] items-center gap-2 rounded-full bg-linear-to-r from-amber-800 to-amber-950 dark:from-[#c4956a] dark:to-[#b88655] text-white dark:text-[#0d0906] px-5 py-2 text-xs font-bold shadow-lg hover:brightness-110 transition active:scale-95 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
          >
            <Plus className="h-4 w-4" />
            <span>Apply New Discount</span>
          </button>

          <button
            type="button"
            onClick={loadData}
            disabled={refreshing}
            aria-label="Refresh Discounts"
            className="flex min-h-[44px] sm:min-h-0 sm:h-10 sm:w-10 items-center justify-center gap-1.5 rounded-2xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 px-3.5 sm:px-0 text-xs font-semibold text-stone-800 dark:text-[#ede8df] backdrop-blur-md hover:border-amber-700 dark:hover:border-[#c4956a] transition disabled:opacity-50 shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            title="Refresh Discounts"
          >
            <RefreshCw className={`h-4 w-4 ${refreshing ? "animate-spin text-amber-700 dark:text-[#c4956a]" : ""}`} />
            <span className="sm:hidden">Refresh</span>
          </button>
        </div>
      </div>

      {/* KPI Stats */}
      <div className="grid gap-5 sm:grid-cols-3">
        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-6 backdrop-blur-xl shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700 dark:text-emerald-400">
            Active Live Offers
          </span>
          <p className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            {activeDiscounts.length}
          </p>
          <p className="mt-2 text-xs text-stone-600 dark:text-[#ede8df]/65">Currently reflected on public ChaiBean website</p>
        </div>

        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-6 backdrop-blur-xl shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
            Archived Audit History
          </span>
          <p className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            {historicalDiscounts.length}
          </p>
          <p className="mt-2 text-xs text-stone-600 dark:text-[#ede8df]/65">Past promotional records preserved for analysis</p>
        </div>

        <div className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-6 backdrop-blur-xl shadow-sm">
          <span className="text-xs font-bold uppercase tracking-[0.2em] text-amber-800 dark:text-[#c4956a]">
            Total Campaigns
          </span>
          <p className="mt-2 font-display text-4xl font-bold tracking-tight text-stone-900 dark:text-[#f5f0e8]">
            {discounts.length}
          </p>
          <p className="mt-2 text-xs text-stone-600 dark:text-[#ede8df]/65">All lifetime promotional discount events</p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap sm:flex-nowrap rounded-2xl sm:rounded-full border border-amber-900/10 dark:border-white/10 p-1 text-xs sm:text-xs font-semibold w-full max-w-lg bg-white/90 dark:bg-[#16100b]/90 shadow-sm gap-1">
        <button
          type="button"
          onClick={() => setTab("all")}
          className={`flex-1 whitespace-nowrap min-h-[44px] sm:min-h-[36px] rounded-full px-3 py-1.5 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
            tab === "all"
              ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
              : "text-stone-600 dark:text-[#ede8df]/70 hover:text-stone-900 dark:hover:text-[#f5f0e8]"
          }`}
        >
          All ({discounts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("active")}
          className={`flex-1 whitespace-nowrap min-h-[44px] sm:min-h-[36px] rounded-full px-3 py-1.5 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
            tab === "active"
              ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
              : "text-stone-600 dark:text-[#ede8df]/70 hover:text-stone-900 dark:hover:text-[#f5f0e8]"
          }`}
        >
          Active ({activeDiscounts.length})
        </button>
        <button
          type="button"
          onClick={() => setTab("history")}
          className={`flex-1 whitespace-nowrap min-h-[44px] sm:min-h-[36px] rounded-full px-3 py-1.5 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] ${
            tab === "history"
              ? "bg-linear-to-r from-amber-800 to-amber-950 text-white font-bold shadow-sm dark:from-[#c4956a] dark:to-[#b88655] dark:text-[#0d0906]"
              : "text-stone-600 dark:text-[#ede8df]/70 hover:text-stone-900 dark:hover:text-[#f5f0e8]"
          }`}
        >
          Archive ({historicalDiscounts.length})
        </button>
      </div>

      {/* Table */}
      <section className="rounded-3xl border border-amber-900/10 dark:border-white/10 bg-white/90 dark:bg-[#16100b]/90 p-4 sm:p-8 backdrop-blur-xl shadow-sm">
        {displayList.length === 0 ? (
          <div className="py-8 sm:py-12 text-center text-stone-700 dark:text-[#ede8df]/80 text-sm sm:text-xs">
            <Percent className="mx-auto h-8 w-8 text-amber-700 dark:text-[#c4956a] mb-2" />
            <p className="font-semibold">No discounts found under current selection.</p>
            <p className="mt-1 text-xs opacity-75">Create a new promotional offer or switch tabs.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead>
                <tr className="border-b border-amber-900/10 dark:border-white/10 bg-amber-900/5 dark:bg-black/20 text-xs font-bold uppercase tracking-wider text-stone-500 dark:text-[#ede8df]/60">
                  <th className="py-3 px-4">Product Name</th>
                  <th className="py-3 px-4">Discount %</th>
                  <th className="py-3 px-4">Original Price</th>
                  <th className="py-3 px-4">Offer Price</th>
                  <th className="py-3 px-4">Start Date</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Authorizer</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-amber-900/5 dark:divide-white/5">
                {displayList.map((disc) => (
                  <tr
                    key={disc._id}
                    className="transition hover:bg-amber-900/5 dark:hover:bg-white/5"
                  >
                    <td className="py-4 px-4 font-bold text-stone-900 dark:text-[#f5f0e8]">{disc.productName}</td>
                    <td className="py-4 px-4">
                      <span className="rounded-full bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300 px-2.5 py-0.5 font-bold">
                        {disc.discountPercentage}% OFF
                      </span>
                    </td>
                    <td className="py-4 px-4 line-through text-stone-500 dark:text-[#ede8df]/60">
                      Rs {disc.originalPrice}
                    </td>
                    <td className="py-4 px-4 font-bold text-emerald-700 dark:text-emerald-400 text-sm">
                      Rs {disc.discountedPrice}
                    </td>
                    <td className="py-4 px-4 text-stone-600 dark:text-[#ede8df]/75">
                      {new Date(disc.startDate).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-4 text-stone-600 dark:text-[#ede8df]/75">
                      {new Date(disc.endDate).toLocaleDateString()}
                    </td>
                    <td className="py-4 px-4 text-stone-700 dark:text-[#ede8df]/80">{disc.createdBy}</td>
                    <td className="py-4 px-4">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${
                          disc.status === "active"
                            ? "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/15 dark:text-emerald-300"
                            : disc.status === "scheduled"
                            ? "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300"
                            : disc.status === "expired"
                            ? "bg-stone-200 text-stone-700 dark:bg-white/10 dark:text-[#ede8df]/70"
                            : "bg-red-100 text-red-800 dark:bg-red-500/15 dark:text-red-300"
                        }`}
                      >
                        <span className="h-1.5 w-1.5 rounded-full bg-current" />
                        {disc.status}
                      </span>
                    </td>
                    <td className="py-4 px-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openEditModal(disc)}
                          className="min-h-[34px] inline-flex items-center gap-1 rounded-lg border border-amber-700/25 bg-amber-50 dark:bg-amber-500/10 px-2.5 py-1 text-xs font-bold text-amber-800 dark:text-[#c4956a] hover:bg-amber-100 dark:hover:bg-amber-500/20 transition"
                        >
                          <Edit2 className="h-3 w-3" />
                          <span>Edit</span>
                        </button>
                        {(disc.status === "active" || disc.status === "scheduled") && (
                          <button
                            type="button"
                            onClick={() => setDiscountToRevoke(disc)}
                            className="min-h-[34px] rounded-lg border border-red-600/30 bg-red-50 dark:bg-red-500/10 px-2.5 py-1 text-xs font-bold text-red-800 dark:text-red-300 hover:bg-red-100 dark:hover:bg-red-500/20 transition outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
                          >
                            Revoke
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* APPLY NEW DISCOUNT MODAL */}
      <Modal
        isOpen={modalOpen}
        onClose={() => !saving && setModalOpen(false)}
        title={editingDiscount ? `Edit Discount: ${editingDiscount.productName}` : "Apply Product Discount"}
        description="Price Promotion"
        maxWidth="max-w-md"
      >
        <form onSubmit={handleCreateDiscount} className="space-y-4 text-xs">
          {/* Product Select */}
          <div>
            <label className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">Select Product</label>
            <Select
              value={selectedProductId}
              onChange={setSelectedProductId}
              options={productOptions}
              placeholder="Choose a product…"
              aria-label="Select Product"
            />
          </div>

          {/* Percentage */}
          <div>
            <label htmlFor="discount-pct" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
              Discount Percentage (%)
            </label>
            <input
              id="discount-pct"
              type="number"
              min="1"
              max="90"
              value={discountPct}
              onChange={(e) => setDiscountPct(e.target.value)}
              className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-stone-900 dark:text-[#f5f0e8] outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a] font-bold"
            />
          </div>

          {/* Live Price Calculation Box */}
          <div className="rounded-2xl border border-amber-700/20 dark:border-[#c4956a]/25 bg-amber-50/70 dark:bg-[#c4956a]/10 p-3 space-y-1">
            <div className="flex justify-between">
              <span className="text-stone-600 dark:text-[#ede8df]/70">Original Price:</span>
              <span className="font-bold text-stone-900 dark:text-[#f5f0e8]">Rs {calculatedOriginalPrice}</span>
            </div>
            <div className="flex justify-between text-emerald-700 dark:text-emerald-400 font-bold text-sm">
              <span>Discounted Customer Price:</span>
              <span>Rs {calculatedDiscountedPrice}</span>
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="discount-start" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
                Start Date
              </label>
              <DatePicker
                id="discount-start"
                value={startDate}
                onChange={(val) => setStartDate(val)}
              />
            </div>
            <div>
              <label htmlFor="discount-end" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
                Expiry Date
              </label>
              <DatePicker
                id="discount-end"
                value={endDate}
                min={startDate}
                onChange={(val) => setEndDate(val)}
              />
            </div>
          </div>

          {/* Note */}
          <div>
            <label htmlFor="discount-note" className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
              Campaign Notes
            </label>
            <input
              id="discount-note"
              type="text"
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="e.g. Winter Holiday Roaster Special"
              className="w-full rounded-2xl border border-black/10 dark:border-white/10 bg-white dark:bg-[#0e0a07] p-3 text-stone-900 dark:text-[#f5f0e8] placeholder:text-stone-400 dark:placeholder:text-[#ede8df]/60 outline-none focus:border-amber-700 dark:focus:border-[#c4956a] focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            />
          </div>

          {/* Optional Promo Banner / Image Upload */}
          <div>
            <label className="block font-bold mb-1.5 text-stone-800 dark:text-[#ede8df]/85">
              Promo Image (Optional)
            </label>
            <div className="flex flex-wrap items-center gap-3">
              {(promoImage || selectedProduct?.image) && (
                <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-amber-900/15 dark:border-white/15 bg-stone-100 dark:bg-white/5">
                  <img
                    src={resolveMediaUrl(promoImage || selectedProduct?.image)}
                    alt="Discount promo preview"
                    onError={(e) => handleImageFallback(e, selectedProduct?.name || "Promo")}
                    className="h-full w-full object-cover"
                  />
                </div>
              )}
              <label className="flex min-h-[36px] items-center gap-1.5 rounded-full border border-black/10 dark:border-white/10 px-3.5 py-1.5 cursor-pointer hover:bg-amber-900/5 dark:hover:bg-white/5 text-xs font-semibold text-stone-800 dark:text-[#ede8df] transition">
                <Upload className="h-3.5 w-3.5" />
                <span>{uploadingImage ? "Uploading…" : promoImage ? "Replace Promo Image" : "Upload Promo Image"}</span>
                <input
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  disabled={uploadingImage}
                  onChange={handlePromoImageUpload}
                  className="hidden"
                />
              </label>
              {promoImage && (
                <button
                  type="button"
                  onClick={handleRemovePromoImage}
                  className="min-h-[36px] rounded-full border border-red-500/25 px-3 py-1.5 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/10 transition"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          {formError && (
            <p className="rounded-xl border border-red-300 bg-red-50 dark:border-red-500/30 dark:bg-red-950/20 p-2.5 text-red-700 dark:text-red-400 font-medium">
              {formError}
            </p>
          )}

          <div className="flex items-center gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => setModalOpen(false)}
              className="flex-1 min-h-[40px] rounded-full border border-black/10 dark:border-white/10 bg-stone-100 dark:bg-white/5 py-2.5 font-bold text-stone-700 dark:text-[#ede8df]/80 hover:bg-stone-200 dark:hover:bg-white/10 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="flex-1 min-h-[40px] rounded-full bg-linear-to-r from-amber-800 to-amber-950 dark:from-[#c4956a] dark:to-[#b88655] text-white dark:text-[#0d0906] py-2.5 font-bold shadow-lg hover:brightness-110 disabled:opacity-50 outline-none focus-visible:ring-2 focus-visible:ring-amber-700 dark:focus-visible:ring-[#c4956a]"
            >
              {saving ? "Applying…" : "Apply Discount"}
            </button>
          </div>
        </form>
      </Modal>
      {/* Confirm Revoke Dialog */}
      <ConfirmDialog
        isOpen={Boolean(discountToRevoke)}
        onClose={() => setDiscountToRevoke(null)}
        onConfirm={confirmRevokeDiscount}
        title="Revoke Promotional Discount"
        message={`Are you sure you want to revoke the ${discountToRevoke?.discountPercentage}% discount on "${discountToRevoke?.productName}"? This will immediately restore the regular price across the café menu.`}
        confirmLabel="Revoke Discount"
        variant="danger"
        isLoading={revoking}
      />
    </div>
  );
}
