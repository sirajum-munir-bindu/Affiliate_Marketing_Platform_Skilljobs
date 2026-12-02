"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MockProduct, MockProductCategory } from "@/lib/db/mock-data";
import { formatBDT, formatBnNumber } from "@/lib/utilities/cn";
import {
  Plus,
  Search,
  Edit3,
  Trash2,
  ExternalLink,
  Package,
  Star,
  CheckCircle2,
  AlertCircle,
  X,
  Tag,
  Sparkles,
  Loader2,
  FolderPlus,
  Layers,
  Check,
  Box,
  Globe,
  Images,
} from "lucide-react";
import { ProductMediaStrip, getSafeExternalUrl } from "@/components/public/ProductMediaStrip";

interface ProductManagementClientProps {
  initialProducts: MockProduct[];
  initialCategories: MockProductCategory[];
}

const DEFAULT_HIGHLIGHTS = [
  "১০০% অরিজিনাল ও মানসম্মত প্রোডাক্ট গ্যারান্টি",
  "দ্রুত ডেলিভারি ও ক্যাশ-অন/bKash পেমেন্ট সুবিধা",
  "অ্যাফিলিয়েট পার্টনারদের জন্য তাৎক্ষণিক কমিশন ট্র্যাকিং",
];

const DEFAULT_FORM: Partial<MockProduct> = {
  title: "",
  titleBn: "",
  slug: "",
  sku: "",
  summaryBn: "",
  descriptionBn: "",
  thumbnail:
    "https://images.unsplash.com/photo-1523275335684-37898b6baf30?w=800&auto=format&fit=crop&q=80",
  galleryImages: [],
  externalUrl: "",
  price: 1500,
  originalPrice: 2000,
  commissionRate: 20,
  isAffiliateEligible: true,
  status: "PUBLISHED",
  categorySlug: "tech-gadgets",
  categoryNameBn: "টেক ও গ্যাজেট",
  productType: "PHYSICAL",
  stockCount: 50,
  brand: "Skilljobs Store",
  highlights: [...DEFAULT_HIGHLIGHTS],
  featured: false,
};

export function ProductManagementClient({
  initialProducts,
  initialCategories,
}: ProductManagementClientProps) {
  const router = useRouter();
  const [products, setProducts] = useState<MockProduct[]>(initialProducts);
  const [categories, setCategories] = useState<MockProductCategory[]>(initialCategories);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [categoryFilter, setCategoryFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  // Create / Edit modal state
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<MockProduct | null>(null);
  const [formData, setFormData] = useState<Partial<MockProduct>>(DEFAULT_FORM);
  const [gallerySlots, setGallerySlots] = useState<[string, string, string, string]>(["", "", "", ""]);
  const [highlightsText, setHighlightsText] = useState(DEFAULT_HIGHLIGHTS.join("\n"));
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Inline category state
  const [showInlineCategoryForm, setShowInlineCategoryForm] = useState(false);
  const [inlineCategoryNameBn, setInlineCategoryNameBn] = useState("");
  const [inlineCategoryNameEn, setInlineCategoryNameEn] = useState("");
  const [isCreatingInlineCategory, setIsCreatingInlineCategory] = useState(false);

  // Category modal state
  const [isCategoryModalOpen, setIsCategoryModalOpen] = useState(false);
  const [newCategoryNameBn, setNewCategoryNameBn] = useState("");
  const [newCategoryNameEn, setNewCategoryNameEn] = useState("");
  const [isSavingCategory, setIsSavingCategory] = useState(false);
  const [deletingCategoryId, setDeletingCategoryId] = useState<string | null>(null);

  // Delete confirmation modal
  const [productToDelete, setProductToDelete] = useState<MockProduct | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const showToast = (type: "success" | "error", message: string) => {
    setFeedback({ type, message });
    setTimeout(() => setFeedback(null), 4000);
  };

  const filteredProducts = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    return products.filter((p) => {
      const matchesSearch =
        !q ||
        p.titleBn.toLowerCase().includes(q) ||
        p.title.toLowerCase().includes(q) ||
        p.slug.toLowerCase().includes(q) ||
        (p.sku && p.sku.toLowerCase().includes(q)) ||
        p.categoryNameBn.toLowerCase().includes(q);
      const matchesStatus = statusFilter === "ALL" || p.status === statusFilter;
      const matchesCategory = categoryFilter === "ALL" || p.categorySlug === categoryFilter;
      const matchesType = typeFilter === "ALL" || p.productType === typeFilter;
      return matchesSearch && matchesStatus && matchesCategory && matchesType;
    });
  }, [products, searchQuery, statusFilter, categoryFilter, typeFilter]);

  const stats = useMemo(() => {
    const published = products.filter((p) => p.status === "PUBLISHED").length;
    const featured = products.filter((p) => p.featured).length;
    const affiliateReady = products.filter((p) => p.isAffiliateEligible).length;
    const avgCommission =
      products.length > 0
        ? Math.round(products.reduce((acc, p) => acc + p.commissionRate, 0) / products.length)
        : 0;
    return { total: products.length, published, featured, affiliateReady, avgCommission };
  }, [products]);

  const openCreateModal = () => {
    setEditingProduct(null);
    const defaultCat = categories[0];
    setFormData({
      ...DEFAULT_FORM,
      categorySlug: defaultCat?.slug || "tech-gadgets",
      categoryNameBn: defaultCat?.nameBn || "টেক ও গ্যাজেট",
    });
    setGallerySlots(["", "", "", ""]);
    setHighlightsText(DEFAULT_HIGHLIGHTS.join("\n"));
    setShowInlineCategoryForm(false);
    setIsModalOpen(true);
  };

  const openEditModal = (product: MockProduct) => {
    setEditingProduct(product);
    setFormData({ ...product });
    const existingGallery = product.galleryImages || [];
    setGallerySlots([
      existingGallery[0] || "",
      existingGallery[1] || "",
      existingGallery[2] || "",
      existingGallery[3] || "",
    ]);
    setHighlightsText((product.highlights || DEFAULT_HIGHLIGHTS).join("\n"));
    setShowInlineCategoryForm(false);
    setIsModalOpen(true);
  };

  const handleCategoryChange = (slug: string) => {
    const cat = categories.find((c) => c.slug === slug);
    setFormData((prev) => ({
      ...prev,
      categorySlug: slug,
      categoryNameBn: cat?.nameBn || prev.categoryNameBn,
    }));
  };

  const handleCreateInlineCategory = async () => {
    if (!inlineCategoryNameBn.trim()) {
      showToast("error", "ক্যাটাগরির বাংলা নাম লিখুন");
      return;
    }
    setIsCreatingInlineCategory(true);
    try {
      const res = await fetch("/api/admin/product-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameBn: inlineCategoryNameBn.trim(),
          name: inlineCategoryNameEn.trim() || inlineCategoryNameBn.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "ক্যাটাগরি তৈরি ব্যর্থ হয়েছে");
      }
      const created: MockProductCategory = data.data;
      setCategories((prev) => [...prev, created]);
      setFormData((prev) => ({
        ...prev,
        categorySlug: created.slug,
        categoryNameBn: created.nameBn,
      }));
      setInlineCategoryNameBn("");
      setInlineCategoryNameEn("");
      setShowInlineCategoryForm(false);
      showToast("success", data.message);
    } catch (err: any) {
      showToast("error", err.message);
    } finally {
      setIsCreatingInlineCategory(false);
    }
  };

  const handleSaveCategoryFromModal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCategoryNameBn.trim()) return;
    setIsSavingCategory(true);
    try {
      const res = await fetch("/api/admin/product-categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nameBn: newCategoryNameBn.trim(),
          name: newCategoryNameEn.trim() || newCategoryNameBn.trim(),
        }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      setCategories((prev) => [...prev, data.data]);
      setNewCategoryNameBn("");
      setNewCategoryNameEn("");
      showToast("success", data.message);
    } catch (err: any) {
      showToast("error", err.message);
    } finally {
      setIsSavingCategory(false);
    }
  };

  const handleDeleteCategory = async (catId: string) => {
    setDeletingCategoryId(catId);
    try {
      const res = await fetch(`/api/admin/product-categories?id=${encodeURIComponent(catId)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      setCategories((prev) => prev.filter((c) => c.id !== catId));
      showToast("success", data.message);
    } catch (err: any) {
      showToast("error", err.message);
    } finally {
      setDeletingCategoryId(null);
    }
  };

  const handleSaveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    try {
      const cleanedGallery = gallerySlots.map((u) => u.trim()).filter(Boolean).slice(0, 4);
      const payload = {
        ...formData,
        galleryImages: cleanedGallery,
        externalUrl: formData.externalUrl?.trim() || "",
        thumbnail: formData.thumbnail?.trim() || cleanedGallery[0] || DEFAULT_FORM.thumbnail,
        price: Number(formData.price) || 0,
        originalPrice: Number(formData.originalPrice) || Number(formData.price) || 0,
        commissionRate: Number(formData.commissionRate) ?? 20,
        stockCount: Number(formData.stockCount) ?? 0,
        highlights: highlightsText
          .split("\n")
          .map((l) => l.trim())
          .filter(Boolean),
      };

      const isEditing = Boolean(editingProduct);
      const res = await fetch("/api/admin/products", {
        method: isEditing ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isEditing ? { id: editingProduct!.id, ...payload } : payload),
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.message || "প্রোডাক্ট সংরক্ষণ ব্যর্থ হয়েছে");
      }

      if (isEditing) {
        setProducts((prev) => prev.map((p) => (p.id === editingProduct!.id ? data.data : p)));
      } else {
        setProducts((prev) => [data.data, ...prev]);
      }

      setIsModalOpen(false);
      showToast("success", data.message);
      router.refresh();
    } catch (err: any) {
      showToast("error", err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleQuickToggleStatus = async (product: MockProduct) => {
    const nextStatus = product.status === "PUBLISHED" ? "UNPUBLISHED" : "PUBLISHED";
    try {
      const res = await fetch("/api/admin/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id, status: nextStatus }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      setProducts((prev) => prev.map((p) => (p.id === product.id ? data.data : p)));
      showToast(
        "success",
        nextStatus === "PUBLISHED"
          ? "প্রোডাক্ট পাবলিশ করা হয়েছে!"
          : "প্রোডাক্ট আনপাবলিশ করা হয়েছে!"
      );
      router.refresh();
    } catch (err: any) {
      showToast("error", err.message);
    }
  };

  const handleQuickToggleFeatured = async (product: MockProduct) => {
    try {
      const res = await fetch("/api/admin/products", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: product.id, featured: !product.featured }),
      });
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      setProducts((prev) => prev.map((p) => (p.id === product.id ? data.data : p)));
      router.refresh();
    } catch (err: any) {
      showToast("error", err.message);
    }
  };

  const handleConfirmDelete = async () => {
    if (!productToDelete) return;
    setIsDeleting(true);
    try {
      const res = await fetch(
        `/api/admin/products?id=${encodeURIComponent(productToDelete.id)}`,
        { method: "DELETE" }
      );
      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.message);
      setProducts((prev) => prev.filter((p) => p.id !== productToDelete.id));
      setProductToDelete(null);
      showToast("success", data.message);
      router.refresh();
    } catch (err: any) {
      showToast("error", err.message);
      setProductToDelete(null);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="space-y-8 max-w-7xl mx-auto pb-12">
      {/* Feedback Toast */}
      {feedback && (
        <div
          className={`fixed bottom-6 right-6 z-50 px-5 py-3.5 rounded-2xl shadow-2xl border flex items-center gap-3 animate-in slide-in-from-bottom-4 duration-200 ${
            feedback.type === "success"
              ? "bg-emerald-950 text-emerald-100 border-emerald-700"
              : "bg-rose-950 text-rose-100 border-rose-700"
          }`}
        >
          {feedback.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-400 shrink-0" />
          )}
          <span className="text-xs sm:text-sm font-bold">{feedback.message}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-[#172033] tracking-tight flex items-center gap-2.5">
            <span>প্রোডাক্ট ম্যানেজমেন্ট</span>
            <span className="text-xs font-extrabold bg-blue-50 text-blue-700 border border-blue-200 px-2.5 py-0.5 rounded-full">
              {formatBnNumber(stats.total)} টি
            </span>
          </h1>
          <p className="text-xs sm:text-sm text-[#64748B] mt-1">
            হোমপেজ ও অ্যাফিলিয়েট মার্কেটিংয়ের জন্য প্রোডাক্ট যুক্ত করুন, কমিশন সেট করুন এবং স্টক নিয়ন্ত্রণ করুন।
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setIsCategoryModalOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold text-xs shadow-2xs transition-all cursor-pointer"
          >
            <Layers className="w-4 h-4 text-blue-600" />
            <span>ক্যাটাগরি ({formatBnNumber(categories.length)})</span>
          </button>

          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#E53945] to-rose-600 hover:from-red-600 hover:to-rose-700 text-white font-black text-xs sm:text-sm shadow-lg shadow-red-500/20 transition-all cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>নতুন প্রোডাক্ট যুক্ত করুন</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">মোট প্রোডাক্ট</span>
            <Package className="w-4 h-4 text-blue-600" />
          </div>
          <div className="text-2xl font-black text-slate-900 mt-2">
            {formatBnNumber(stats.total)} টি
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">পাবলিশড (লাইভ)</span>
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
          </div>
          <div className="text-2xl font-black text-emerald-600 mt-2">
            {formatBnNumber(stats.published)} টি
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">ফিচার্ড প্রোডাক্ট</span>
            <Star className="w-4 h-4 text-amber-500" />
          </div>
          <div className="text-2xl font-black text-amber-600 mt-2">
            {formatBnNumber(stats.featured)} টি
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-500">গড় অ্যাফিলিয়েট কমিশন</span>
            <Sparkles className="w-4 h-4 text-[#E53945]" />
          </div>
          <div className="text-2xl font-black text-[#E53945] mt-2">
            {formatBnNumber(stats.avgCommission)}%
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs grid grid-cols-1 md:grid-cols-4 gap-3">
        <div className="relative md:col-span-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="প্রোডাক্ট নাম বা SKU খুঁজুন..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-xs font-semibold text-slate-800 focus:outline-none focus:border-blue-500"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
        >
          <option value="ALL">সকল স্ট্যাটাস</option>
          <option value="PUBLISHED">পাবলিশড (PUBLISHED)</option>
          <option value="DRAFT">ড্রাফট (DRAFT)</option>
          <option value="UNPUBLISHED">আনপাবলিশড (UNPUBLISHED)</option>
        </select>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
        >
          <option value="ALL">সকল ক্যাটাগরি</option>
          {categories.map((cat) => (
            <option key={cat.id} value={cat.slug}>
              {cat.nameBn}
            </option>
          ))}
        </select>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-700"
        >
          <option value="ALL">সব ধরন (All Types)</option>
          <option value="PHYSICAL">ফিজিক্যাল প্রোডাক্ট</option>
          <option value="DIGITAL">ডিজিটাল প্রোডাক্ট</option>
          <option value="EXTERNAL">এক্সটার্নাল ওয়েবসাইট প্রোডাক্ট</option>
        </select>
      </div>

      {/* Product List */}
      {filteredProducts.length === 0 ? (
        <div className="bg-white rounded-3xl border border-dashed border-slate-300 p-14 text-center space-y-3">
          <Package className="w-12 h-12 text-slate-300 mx-auto" />
          <h3 className="text-base font-black text-slate-800">কোনো প্রোডাক্ট পাওয়া যায়নি</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            আপনার প্রথম প্রোডাক্ট যুক্ত করুন যাতে হোমপেজ ও অ্যাফিলিয়েট মার্কেটার ড্যাশবোর্ডে এটি প্রদর্শিত হয়।
          </p>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#E53945] text-white text-xs font-bold shadow-md cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>প্রোডাক্ট যুক্ত করুন</span>
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredProducts.map((product) => {
            const commissionAmt = Math.round((product.price * product.commissionRate) / 100);
            return (
              <div
                key={product.id}
                className="bg-white rounded-3xl border border-slate-200/90 overflow-hidden shadow-xs hover:shadow-xl transition-all flex flex-col justify-between"
              >
                <div>
                  <div className="relative aspect-video w-full bg-slate-100 overflow-hidden group">
                    <ProductMediaStrip product={product} />
                    <div className="absolute top-3 left-3 flex items-center gap-1.5">
                      <span
                        className={`text-[10px] font-black px-2.5 py-1 rounded-lg shadow-xs ${
                          product.status === "PUBLISHED"
                            ? "bg-emerald-600 text-white"
                            : product.status === "DRAFT"
                            ? "bg-amber-500 text-white"
                            : "bg-slate-700 text-white"
                        }`}
                      >
                        {product.status}
                      </span>
                      {product.isAffiliateEligible && (
                        <span className="bg-[#E53945] text-white text-[10px] font-black px-2.5 py-1 rounded-lg shadow-xs">
                          {product.commissionRate}% কমিশন
                        </span>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleQuickToggleFeatured(product)}
                      title="ফিচার্ড টগল"
                      className={`absolute top-3 right-3 p-1.5 rounded-lg border transition-colors cursor-pointer ${
                        product.featured
                          ? "bg-amber-400 text-slate-900 border-amber-300"
                          : "bg-black/50 text-white border-white/20 hover:bg-black/70"
                      }`}
                    >
                      <Star className="w-3.5 h-3.5" />
                    </button>

                    <div className="absolute bottom-3 left-3 bg-black/75 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-md">
                      {product.productType === "EXTERNAL" || getSafeExternalUrl(product.externalUrl)
                        ? "এক্সটার্নাল ওয়েবসাইট"
                        : product.productType === "DIGITAL"
                        ? "ডিজিটাল"
                        : `স্টক: ${formatBnNumber(product.stockCount)}`}
                    </div>
                    <div className="absolute bottom-3 right-3 bg-black/75 text-white text-[10px] font-bold px-2.5 py-0.5 rounded-md inline-flex items-center gap-1">
                      <Tag className="w-3 h-3" />
                      <span>{product.categoryNameBn}</span>
                    </div>
                  </div>

                  <div className="p-5 space-y-3">
                    <div>
                      <h3 className="font-black text-base text-slate-900 line-clamp-2">
                        {product.titleBn}
                      </h3>
                      <p className="text-[11px] text-slate-400 font-mono mt-0.5">
                        {product.sku || product.slug}
                      </p>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {product.summaryBn}
                    </p>

                    <div className="p-3 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-between gap-2">
                      {getSafeExternalUrl(product.externalUrl) ? (
                        <a
                          href={getSafeExternalUrl(product.externalUrl)!}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-xs font-bold text-blue-600 hover:underline inline-flex items-center gap-1.5 truncate"
                        >
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{product.externalUrl}</span>
                        </a>
                      ) : (
                        <>
                          <div>
                            <span className="text-base font-black text-slate-900">
                              {formatBDT(product.price)}
                            </span>
                            {product.originalPrice > product.price && (
                              <span className="text-xs text-slate-400 line-through ml-2">
                                {formatBDT(product.originalPrice)}
                              </span>
                            )}
                          </div>
                          {product.isAffiliateEligible && (
                            <span className="text-[11px] font-extrabold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-lg">
                              কমিশন: {formatBDT(commissionAmt)}
                            </span>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-slate-100 bg-slate-50/70 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => handleQuickToggleStatus(product)}
                    className="text-[11px] font-bold px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                  >
                    {product.status === "PUBLISHED" ? "আনপাবলিশ" : "পাবলিশ করুন"}
                  </button>

                  <div className="flex items-center gap-1.5">
                    <Link
                      href={`/products/${product.slug}`}
                      target="_blank"
                      className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-blue-50 text-slate-600 hover:text-blue-600"
                      title="প্রিভিউ"
                    >
                      <ExternalLink className="w-3.5 h-3.5" />
                    </Link>
                    <button
                      type="button"
                      onClick={() => openEditModal(product)}
                      className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-amber-50 text-slate-600 hover:text-amber-600 cursor-pointer"
                      title="এডিট"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setProductToDelete(product)}
                      className="p-2 rounded-lg border border-slate-200 bg-white hover:bg-rose-50 text-slate-600 hover:text-rose-600 cursor-pointer"
                      title="ডিলিট"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create / Edit Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden my-auto max-h-[92vh] flex flex-col">
            <div className="bg-[#0B1120] text-white px-6 py-4 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2.5">
                <Box className="w-5 h-5 text-[#E53945]" />
                <h2 className="font-black text-base">
                  {editingProduct ? "প্রোডাক্ট আপডেট করুন" : "নতুন প্রোডাক্ট যুক্ত করুন"}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveProduct} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">প্রোডাক্টের নাম (বাংলা) *</label>
                  <input
                    type="text"
                    required
                    value={formData.titleBn || ""}
                    onChange={(e) => setFormData({ ...formData, titleBn: e.target.value })}
                    placeholder="যেমন: প্রো মেকানিক্যাল কিবোর্ড"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">Product Title (English)</label>
                  <input
                    type="text"
                    value={formData.title || ""}
                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                    placeholder="e.g. Pro Mechanical Keyboard"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">URL Slug</label>
                  <input
                    type="text"
                    value={formData.slug || ""}
                    onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                    placeholder="auto-generated"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">SKU / কোড</label>
                  <input
                    type="text"
                    value={formData.sku || ""}
                    onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                    placeholder="SKU-101"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-mono"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">ব্র্যান্ড</label>
                  <input
                    type="text"
                    value={formData.brand || ""}
                    onChange={(e) => setFormData({ ...formData, brand: e.target.value })}
                    placeholder="Skilljobs Store"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold"
                  />
                </div>
              </div>

              {/* Category with inline creator */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">ক্যাটাগরি</label>
                  <button
                    type="button"
                    onClick={() => setShowInlineCategoryForm(!showInlineCategoryForm)}
                    className="text-[11px] font-bold text-blue-600 hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <FolderPlus className="w-3.5 h-3.5" />
                    <span>+ নতুন ক্যাটাগরি</span>
                  </button>
                </div>

                {showInlineCategoryForm ? (
                  <div className="p-3 rounded-xl bg-blue-50/70 border border-blue-200 flex flex-col sm:flex-row gap-2">
                    <input
                      type="text"
                      value={inlineCategoryNameBn}
                      onChange={(e) => setInlineCategoryNameBn(e.target.value)}
                      placeholder="বাংলা নাম (যেমন: অফিস অ্যাক্সেসরিজ)"
                      className="flex-1 px-3 py-2 rounded-lg border border-blue-200 bg-white text-xs"
                    />
                    <input
                      type="text"
                      value={inlineCategoryNameEn}
                      onChange={(e) => setInlineCategoryNameEn(e.target.value)}
                      placeholder="English Name"
                      className="flex-1 px-3 py-2 rounded-lg border border-blue-200 bg-white text-xs"
                    />
                    <button
                      type="button"
                      disabled={isCreatingInlineCategory}
                      onClick={handleCreateInlineCategory}
                      className="px-3.5 py-2 rounded-lg bg-blue-600 text-white text-xs font-bold cursor-pointer flex items-center gap-1"
                    >
                      <Check className="w-3.5 h-3.5" />
                      <span>যুক্ত</span>
                    </button>
                  </div>
                ) : (
                  <select
                    value={formData.categorySlug || ""}
                    onChange={(e) => handleCategoryChange(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    {categories.map((cat) => (
                      <option key={cat.id} value={cat.slug}>
                        {cat.nameBn} ({cat.name})
                      </option>
                    ))}
                  </select>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">বিক্রয় মূল্য (৳) *</label>
                  <input
                    type="number"
                    min={0}
                    required
                    value={formData.price ?? 0}
                    onChange={(e) => setFormData({ ...formData, price: Number(e.target.value) })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">পূর্বের মূল্য (৳)</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.originalPrice ?? 0}
                    onChange={(e) =>
                      setFormData({ ...formData, originalPrice: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">কমিশন হার (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step="0.5"
                    value={formData.commissionRate ?? 20}
                    onChange={(e) =>
                      setFormData({ ...formData, commissionRate: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-[#E53945]"
                  />
                </div>
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">স্টক সংখ্যা</label>
                  <input
                    type="number"
                    min={0}
                    value={formData.stockCount ?? 0}
                    onChange={(e) =>
                      setFormData({ ...formData, stockCount: Number(e.target.value) })
                    }
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">প্রোডাক্টের ধরন</label>
                  <select
                    value={formData.productType || "PHYSICAL"}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        productType: e.target.value as "PHYSICAL" | "DIGITAL" | "EXTERNAL",
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="PHYSICAL">ফিজিক্যাল প্রোডাক্ট (Physical)</option>
                    <option value="DIGITAL">ডিজিটাল প্রোডাক্ট (Digital)</option>
                    <option value="EXTERNAL">অন্য ওয়েবসাইটের প্রোডাক্ট (External Link)</option>
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-bold text-slate-700">স্ট্যাটাস</label>
                  <select
                    value={formData.status || "PUBLISHED"}
                    onChange={(e) =>
                      setFormData({
                        ...formData,
                        status: e.target.value as MockProduct["status"],
                      })
                    }
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold bg-white"
                  >
                    <option value="PUBLISHED">পাবলিশড (PUBLISHED)</option>
                    <option value="DRAFT">ড্রাফট (DRAFT)</option>
                    <option value="UNPUBLISHED">আনপাবলিশড (UNPUBLISHED)</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-blue-600" />
                  <span>ওয়েবসাইট লিংক (External Website URL — ঐচ্ছিক)</span>
                </label>
                <input
                  type="url"
                  value={formData.externalUrl || ""}
                  onChange={(e) => setFormData({ ...formData, externalUrl: e.target.value })}
                  placeholder="https://example.com/your-product-or-collection"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-blue-200 bg-blue-50/40 focus:bg-white text-xs font-mono"
                />
                <p className="text-[11px] text-slate-500">
                  ওয়েবসাইট লিংক দিলে ইউজার কার্ড বা ছবিতে ক্লিক করলেই সরাসরি ওই ওয়েবসাইটে চলে যাবে।
                </p>
              </div>

              <div className="space-y-2 p-4 rounded-2xl bg-slate-50 border border-slate-200/80">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <Images className="w-4 h-4 text-[#E53945]" />
                    <span>২ থেকে ৪টি ইমেজ গ্যালারি (পাশাপাশি শোকেস কার্ড)</span>
                  </label>
                  <span className="text-[10px] font-bold text-slate-500">
                    {gallerySlots.filter((s) => s.trim()).length}/4 ছবি
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[0, 1, 2, 3].map((slotIdx) => (
                    <input
                      key={slotIdx}
                      type="url"
                      value={gallerySlots[slotIdx]}
                      onChange={(e) => {
                        const next = [...gallerySlots] as [string, string, string, string];
                        next[slotIdx] = e.target.value;
                        setGallerySlots(next);
                      }}
                      placeholder={`ছবি ${slotIdx + 1} URL (https://...)`}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs"
                    />
                  ))}
                </div>

                {gallerySlots.filter((s) => s.trim()).length >= 2 && (
                  <div className="pt-2">
                    <div className="text-[11px] font-bold text-slate-600 mb-1.5">লাইভ কার্ড প্রিভিউ:</div>
                    <div className="aspect-video max-w-sm rounded-xl overflow-hidden border border-slate-200">
                      <ProductMediaStrip
                        product={{
                          titleBn: formData.titleBn || "Preview",
                          thumbnail: formData.thumbnail || "",
                          galleryImages: gallerySlots.map((s) => s.trim()).filter(Boolean),
                        }}
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  মূল থাম্বনেইল ছবির URL (গ্যালারি ফাঁকা থাকলে ব্যবহৃত হবে)
                </label>
                <input
                  type="url"
                  value={formData.thumbnail || ""}
                  onChange={(e) => setFormData({ ...formData, thumbnail: e.target.value })}
                  placeholder="https://..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">সংক্ষিপ্ত বিবরণ (বাংলা)</label>
                <input
                  type="text"
                  value={formData.summaryBn || ""}
                  onChange={(e) => setFormData({ ...formData, summaryBn: e.target.value })}
                  placeholder="কার্ডে দেখানোর জন্য ১-২ লাইনের সারসংক্ষেপ"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">বিস্তারিত বিবরণ (বাংলা)</label>
                <textarea
                  rows={3}
                  value={formData.descriptionBn || ""}
                  onChange={(e) => setFormData({ ...formData, descriptionBn: e.target.value })}
                  placeholder="প্রোডাক্টের সম্পূর্ণ ফিচার ও স্পেসিফিকেশন..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold text-slate-700">
                  মূল বৈশিষ্ট্য / হাইলাইটস (প্রতি লাইনে একটি)
                </label>
                <textarea
                  rows={3}
                  value={highlightsText}
                  onChange={(e) => setHighlightsText(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs"
                />
              </div>

              <div className="flex flex-wrap items-center gap-6 pt-1">
                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.isAffiliateEligible ?? true}
                    onChange={(e) =>
                      setFormData({ ...formData, isAffiliateEligible: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#E53945]"
                  />
                  <span>অ্যাফিলিয়েট মার্কেটিংয়ের জন্য প্রযোজ্য</span>
                </label>

                <label className="flex items-center gap-2 text-xs font-bold text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={formData.featured ?? false}
                    onChange={(e) => setFormData({ ...formData, featured: e.target.checked })}
                    className="w-4 h-4 accent-amber-500"
                  />
                  <span>হোমপেজে ফিচার্ড করুন</span>
                </label>
              </div>

              <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  বাতিল
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2.5 rounded-xl bg-[#E53945] hover:bg-red-600 text-white text-xs font-black shadow-md flex items-center gap-2 cursor-pointer disabled:opacity-60"
                >
                  {isSubmitting && <Loader2 className="w-4 h-4 animate-spin" />}
                  <span>{editingProduct ? "আপডেট সেভ করুন" : "প্রোডাক্ট তৈরি করুন"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Category Management Modal */}
      {isCategoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-lg w-full overflow-hidden">
            <div className="bg-[#0B1120] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-black text-sm">প্রোডাক্ট ক্যাটাগরি ম্যানেজমেন্ট</h3>
              <button
                type="button"
                onClick={() => setIsCategoryModalOpen(false)}
                className="text-slate-400 hover:text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <form onSubmit={handleSaveCategoryFromModal} className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <input
                  type="text"
                  required
                  value={newCategoryNameBn}
                  onChange={(e) => setNewCategoryNameBn(e.target.value)}
                  placeholder="বাংলা নাম *"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <input
                  type="text"
                  value={newCategoryNameEn}
                  onChange={(e) => setNewCategoryNameEn(e.target.value)}
                  placeholder="English Name"
                  className="px-3 py-2 rounded-xl border border-slate-200 text-xs"
                />
                <button
                  type="submit"
                  disabled={isSavingCategory}
                  className="px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold cursor-pointer"
                >
                  যুক্ত করুন
                </button>
              </form>

              <div className="space-y-2 max-h-64 overflow-y-auto">
                {categories.map((cat) => (
                  <div
                    key={cat.id}
                    className="flex items-center justify-between p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs"
                  >
                    <div>
                      <p className="font-bold text-slate-900">{cat.nameBn}</p>
                      <p className="text-[11px] text-slate-400 font-mono">{cat.slug}</p>
                    </div>
                    <button
                      type="button"
                      disabled={deletingCategoryId === cat.id}
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Product Modal */}
      {productToDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs">
          <div className="bg-white rounded-3xl border border-slate-200 shadow-2xl max-w-md w-full p-6 space-y-4">
            <h3 className="font-black text-base text-slate-900">প্রোডাক্ট ডিলিট নিশ্চিত করুন</h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              আপনি কি নিশ্চিত যে <strong>{productToDelete.titleBn}</strong> প্রোডাক্টটি স্থায়ীভাবে ডিলিট করতে চান?
            </p>
            <div className="flex justify-end gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => setProductToDelete(null)}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 cursor-pointer"
              >
                বাতিল
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer flex items-center gap-1.5"
              >
                {isDeleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>ডিলিট করুন</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
