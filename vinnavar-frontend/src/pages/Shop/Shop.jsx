import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Swal from "sweetalert2";
import "@fortawesome/fontawesome-free/css/all.min.css";
import ScrollToTop from "../ScrollToTop";
import { API_BASE_URL, fetchCategories, fetchProducts, getImageUrl, toggleWishlist } from "../../services/api";
import { ProductSkeleton } from "../../Component/Skeleton";
import { useTranslation } from "react-i18next";
import { calculateUSP } from "../../utils/usp";

const assortment = getImageUrl("/media/site/assortment-citrus-fruits.png");

const Product = () => {
  const { t, i18n } = useTranslation();
  const currentLang = i18n.language || "en";
  const [searchParams] = useSearchParams();
  const [categories, setCategories] = useState([]);
  const [products, setProducts] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [selectedVariants, setSelectedVariants] = useState({});
  const [searchTerm, setSearchTerm] = useState("");
  const [sortBy, setSortBy] = useState("Featured");
  const [loading, setLoading] = useState(true);
  const [mobileCategoryOpen, setMobileCategoryOpen] = useState(false);

  useEffect(() => {
    if (mobileCategoryOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileCategoryOpen]);

  useEffect(() => {
    const catParam = searchParams.get("category");
    if (catParam) {
      setSelectedCategoryId(parseInt(catParam));
    }
    const searchParam = searchParams.get("search");
    if (searchParam) {
      setSearchTerm(searchParam);
    }
  }, [searchParams]);

  useEffect(() => {
    const loadData = async () => {
      setLoading(true);
      try {
        const [catData, prodData] = await Promise.all([
          fetchCategories(),
          fetchProducts()
        ]);
        setCategories(catData || []);
        setProducts(prodData || []);

        const defaults = {};
        (prodData || []).forEach((prod) => {
          const default5kg = prod.variants?.find((v) => v.variantName?.toLowerCase().replace(/\s+/g, "") === "5kg");
          const defaultVar = default5kg || prod.variants?.find((v) => v.default || v.isDefault) || prod.variants?.[0];
          if (defaultVar) {
            defaults[prod.id] = defaultVar;
          }
        });
        setSelectedVariants(defaults);
      } catch (err) {
        console.error("Error loading shop data", err);
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, []);

  const handleVariantChange = (productId, variantId) => {
    const product = products.find((p) => p.id === productId);
    const variant = product?.variants?.find((v) => v.id === parseInt(variantId));
    if (variant) {
      setSelectedVariants((prev) => ({ ...prev, [productId]: variant }));
    }
  };

  const handleAddToCart = async (product) => {
    const variant = selectedVariants[product.id] || product.variants?.[0];
    if (!variant) return;

    let cartId = localStorage.getItem("vinnavar_cart_id");
    if (!cartId) {
      cartId = "cart_" + Math.random().toString(36).substring(2, 11);
      localStorage.setItem("vinnavar_cart_id", cartId);
    }

    try {
      const response = await fetch(`${API_BASE_URL}/cart/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          cartId: cartId,
          productId: product.id,
          variantId: variant.id,
          quantity: 1
        })
      });

      if (response.ok) {
        window.dispatchEvent(new Event("cartUpdated"));
        window.dispatchEvent(new Event("purchaseIntent"));
        const prodName = product.nameTranslations?.[currentLang] || product.name;
        Swal.fire({
          icon: "success",
          title: t("added_to_cart") || "Added to Cart",
          text: `${prodName} (${variant.variantName}) added to cart!`,
          timer: 2000,
          showConfirmButton: false
        });
      }
    } catch (err) {
      Swal.fire("Cart Error", "Failed to add product to cart.", "error");
    }
  };

  const handleToggleWishlist = async (product) => {
    const variant = selectedVariants[product.id] || product.variants?.[0];
    try {
      await toggleWishlist(product.id, variant?.id);
      const prodName = product.nameTranslations?.[currentLang] || product.name;
      Swal.fire({
        icon: "success",
        title: "Wishlist Updated",
        text: `${prodName} updated in your wishlist!`,
        timer: 1200,
        showConfirmButton: false
      });
    } catch (err) {
      Swal.fire("Wishlist Error", "Could not update wishlist.", "error");
    }
  };

  // Include all active categories from backend
  const activeCategories = categories.filter((cat) => cat.active !== false);

  // Filter products based on category & search term
  let filteredProducts = products.filter((p) => {
    const matchesCategory = selectedCategoryId ? p.category?.id === selectedCategoryId : true;
    if (!matchesCategory) return false;
    if (!searchTerm.trim()) return true;

    const term = searchTerm.toLowerCase();
    const pName = (p.name || "").toLowerCase();
    const pDesc = (p.shortDescription || "").toLowerCase();
    const tName = (p.nameTranslations?.[currentLang] || "").toLowerCase();
    const tDesc = (p.descriptionTranslations?.[currentLang] || "").toLowerCase();

    return (
      pName.includes(term) ||
      pDesc.includes(term) ||
      tName.includes(term) ||
      tDesc.includes(term)
    );
  });

  // Sort products
  if (sortBy === "Low to High") {
    filteredProducts.sort((a, b) => {
      const pA = selectedVariants[a.id]?.discountPrice || selectedVariants[a.id]?.price || 0;
      const pB = selectedVariants[b.id]?.discountPrice || selectedVariants[b.id]?.price || 0;
      return pA - pB;
    });
  } else if (sortBy === "High to Low") {
    filteredProducts.sort((a, b) => {
      const pA = selectedVariants[a.id]?.discountPrice || selectedVariants[a.id]?.price || 0;
      const pB = selectedVariants[b.id]?.discountPrice || selectedVariants[b.id]?.price || 0;
      return pB - pA;
    });
  }

  const selectedCategoryObj = categories.find((c) => c.id === selectedCategoryId);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-transparent py-8 px-4 sm:px-6 lg:px-8">
      <ScrollToTop />
      {loading ? (
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="w-48 h-8 bg-slate-200/80 dark:bg-stone-800/80 rounded-full animate-pulse"></div>
          <ProductSkeleton count={6} />
        </div>
      ) : (
        <div className="max-w-7xl mx-auto space-y-8">
          
          {/* Breadcrumb Navigation */}
          <nav aria-label="Breadcrumb" className="flex items-center text-xs sm:text-sm font-medium text-slate-500 dark:text-amber-200/70 space-x-2">
            <Link to="/" className="text-emerald-600 dark:text-emerald-400 hover:text-emerald-700 font-bold transition-colors">
              {t("nav_home")}
            </Link>
            <span>/</span>
            <span className="text-slate-900 dark:text-amber-100 font-semibold">{t("nav_shop_catalog")}</span>
          </nav>

          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            
            {/* Sidebar Column: Categories & Search (Desktop Only) */}
            <div className="hidden lg:block lg:col-span-1 space-y-6">
              
              {/* Categories Card */}
              <div className="bg-white dark:bg-stone-900/85 rounded-3xl p-6 border border-slate-100 dark:border-amber-400/20 shadow-sm space-y-4 backdrop-blur-xs">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-amber-400/20">
                  <h3 className="font-extrabold text-slate-900 dark:text-amber-100 text-base uppercase tracking-wider">
                    {t("categories")}
                  </h3>
                  <span className="text-xs font-bold text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/60 px-2.5 py-0.5 rounded-full border border-emerald-200/50 dark:border-emerald-700/50">
                    {activeCategories.length}
                  </span>
                </div>
                <div className="space-y-1">
                  <button
                    type="button"
                    className={`w-full text-left px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                      selectedCategoryId === null
                        ? "bg-emerald-700 text-white shadow-md shadow-emerald-700/20"
                        : "text-slate-700 dark:text-amber-200/90 hover:bg-slate-50 dark:hover:bg-stone-800 hover:text-emerald-700 dark:hover:text-amber-300"
                    }`}
                    onClick={() => setSelectedCategoryId(null)}
                  >
                    🌱 {t("all_categories")}
                  </button>
                  {activeCategories.map((cat) => (
                    <button
                      type="button"
                      key={cat.id}
                      className={`w-full text-left px-4 py-2.5 rounded-2xl text-xs font-bold transition-all ${
                        selectedCategoryId === cat.id
                          ? "bg-emerald-700 text-white shadow-md shadow-emerald-700/20"
                          : "text-slate-600 dark:text-amber-200/80 hover:bg-slate-50 dark:hover:bg-stone-800 hover:text-emerald-700 dark:hover:text-amber-300"
                      }`}
                      onClick={() => setSelectedCategoryId(cat.id)}
                    >
                      {cat.nameTranslations?.[currentLang] || cat.name}
                    </button>
                  ))}
                </div>
              </div>

              {/* Product Search Card */}
              <div className="bg-white dark:bg-stone-900/85 rounded-3xl p-6 border border-slate-100 dark:border-amber-400/20 shadow-sm space-y-3 backdrop-blur-xs">
                <h3 className="font-extrabold text-slate-900 dark:text-amber-100 text-xs uppercase tracking-wider pb-2 border-b border-slate-100 dark:border-amber-400/20">
                  {t("search_catalog")}
                </h3>
                <div className="relative">
                  <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-stone-400 text-sm">🔍</span>
                  <input
                    type="text"
                    className="w-full pl-10 pr-9 py-2.5 bg-slate-50 dark:bg-stone-800/90 border border-slate-200 dark:border-amber-400/25 rounded-2xl text-slate-900 dark:text-amber-100 text-xs font-medium focus:ring-2 focus:ring-emerald-500 outline-none transition-all placeholder:text-slate-400 dark:placeholder:text-stone-400"
                    placeholder={t("search_placeholder")}
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                  {searchTerm && (
                    <button
                      type="button"
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 dark:text-stone-400 hover:text-slate-600 dark:hover:text-amber-200 text-xs"
                      onClick={() => setSearchTerm("")}
                    >
                      ✕
                    </button>
                  )}
                </div>
              </div>

              {/* Banner Offer Card */}
              <div
                className="relative rounded-3xl overflow-hidden shadow-md p-6 text-white text-center flex flex-col justify-center min-h-[260px]"
                style={{ backgroundImage: `url(${assortment})`, backgroundSize: "cover", backgroundPosition: "center" }}
              >
                <div className="absolute inset-0 bg-slate-900/60 backdrop-blur-[2px]"></div>
                <div className="relative z-10 space-y-3">
                  <span className="inline-block px-3 py-1 bg-emerald-500/30 text-emerald-200 text-[10px] font-extrabold uppercase tracking-widest rounded-full border border-emerald-400/30">
                    {t("farm_fresh")}
                  </span>
                  <h4 className="text-xl font-black">{t("pure_organic")}</h4>
                  <p className="text-xs text-slate-200">{t("cert_grains_oils")}</p>
                  <div>
                    <button
                      type="button"
                      className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-full shadow-lg shadow-emerald-600/30 transition-all active:scale-95"
                      onClick={() => { setSelectedCategoryId(null); setSearchTerm(""); }}
                    >
                      {t("shop_all_items")}
                    </button>
                  </div>
                </div>
              </div>

            </div>

            {/* Main Content Column: Catalog Header & Grid */}
            <div className="lg:col-span-3 space-y-4">
              
              {/* Filter Controls & Products Count Bar */}
              <div className="bg-white dark:bg-stone-900/85 rounded-2xl p-3 sm:p-4 border border-slate-100 dark:border-amber-400/20 shadow-sm flex flex-wrap items-center justify-between gap-3 backdrop-blur-xs">
                {/* Left Side: Mobile Categories Menu Button & Active Filter Pill */}
                <div className="flex items-center gap-2.5 flex-wrap">
                  {/* Dedicated Menu Icon Button on Mobile (Top Left) */}
                  <button
                    type="button"
                    onClick={() => setMobileCategoryOpen(true)}
                    className="lg:hidden inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-sm shadow-emerald-700/20 transition-all active:scale-95 cursor-pointer"
                    title="Browse Categories"
                  >
                    <span className="text-sm">☰</span>
                    <span>{t("categories", "Categories")}</span>
                    <span className="bg-white/20 px-1.5 py-0.5 rounded-full text-[10px] font-black">
                      {selectedCategoryObj ? "1" : activeCategories.length}
                    </span>
                  </button>

                  {/* Active Category Chip / Badge or All Products Title */}
                  {selectedCategoryObj ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200/80 dark:border-emerald-700/60">
                      <span>🌱 {selectedCategoryObj.nameTranslations?.[currentLang] || selectedCategoryObj.name}</span>
                      <button
                        type="button"
                        onClick={() => setSelectedCategoryId(null)}
                        className="w-4 h-4 rounded-full bg-emerald-200/70 dark:bg-emerald-800 text-emerald-900 dark:text-emerald-100 hover:bg-emerald-300 flex items-center justify-center text-[10px] font-black transition-colors"
                        title="Clear Category Filter"
                      >
                        ✕
                      </button>
                    </span>
                  ) : (
                    <h2 className="hidden sm:inline-block font-extrabold text-slate-900 dark:text-amber-100 text-sm sm:text-base">
                      🌱 {t("all_organic_products", "All Organic Products")}
                    </h2>
                  )}

                  <div className="text-xs font-medium text-slate-600 dark:text-amber-200/80 hidden sm:block">
                    {t("showing")} <span className="font-extrabold text-slate-900 dark:text-amber-400">{filteredProducts.length}</span> {t("organic_products_count")}
                  </div>
                </div>

                {/* Right Side: Product Count & Sort */}
                <div className="flex items-center gap-2.5 ml-auto">
                  <div className="text-xs font-medium text-slate-600 dark:text-amber-200/80 sm:hidden">
                    <span className="font-extrabold text-slate-900 dark:text-amber-400">{filteredProducts.length}</span> items
                  </div>

                  <select
                    className="py-2 px-3 sm:px-4 bg-slate-50 dark:bg-stone-800/90 border border-slate-200 dark:border-amber-400/25 rounded-xl text-xs font-bold text-slate-800 dark:text-amber-100 outline-none focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                    value={sortBy}
                    onChange={(e) => setSortBy(e.target.value)}
                  >
                    <option value="Featured">{t("sort_featured")}</option>
                    <option value="Low to High">{t("price_low_high")}</option>
                    <option value="High to Low">{t("price_high_low")}</option>
                  </select>
                </div>
              </div>

              {/* Quick Horizontal Scrollable Category Pills on Mobile */}
              <div className="lg:hidden flex items-center gap-1.5 overflow-x-auto pb-1 pt-0.5 no-scrollbar">
                <button
                  type="button"
                  onClick={() => setSelectedCategoryId(null)}
                  className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
                    selectedCategoryId === null
                      ? "bg-emerald-700 text-white shadow-xs"
                      : "bg-white dark:bg-stone-800 text-slate-700 dark:text-amber-100 border border-slate-200 dark:border-stone-700 hover:bg-slate-50"
                  }`}
                >
                  🌱 {t("all_categories", "All")}
                </button>
                {activeCategories.map((cat) => {
                  const isSelected = selectedCategoryId === cat.id;
                  const catName = cat.nameTranslations?.[currentLang] || cat.name;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setSelectedCategoryId(cat.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-bold shrink-0 transition-all ${
                        isSelected
                          ? "bg-emerald-700 text-white shadow-xs"
                          : "bg-white dark:bg-stone-800 text-slate-700 dark:text-amber-100 border border-slate-200 dark:border-stone-700 hover:bg-slate-50"
                      }`}
                    >
                      {catName}
                    </button>
                  );
                })}
              </div>

              {/* Products Grid */}
              {filteredProducts.length === 0 ? (
                <div className="bg-white dark:bg-stone-900/85 rounded-3xl p-8 sm:p-12 border border-slate-100 dark:border-amber-400/20 shadow-sm text-center space-y-6 backdrop-blur-xs">
                  <div className="w-16 h-16 bg-amber-50 dark:bg-amber-950/60 rounded-2xl flex items-center justify-center mx-auto text-3xl text-amber-600 dark:text-amber-300 border border-amber-200/60 dark:border-amber-700/60 shadow-sm">
                    🛠️
                  </div>
                  
                  <div className="space-y-2 max-w-xl mx-auto">
                    <h3 className="font-extrabold text-slate-900 dark:text-amber-100 text-lg sm:text-xl">
                      New stock arriving soon for this category!
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-500 dark:text-amber-200/70 font-medium">
                      We are currently refreshing our harvest selection for <span className="font-bold text-emerald-700 dark:text-emerald-400">{(selectedCategoryObj?.nameTranslations?.[currentLang] || selectedCategoryObj?.name) || "this category"}</span>. For instant queries or bulk availability, feel free to contact us directly.
                    </p>
                  </div>

                  <div className="inline-flex flex-wrap items-center justify-center gap-3 bg-slate-50 dark:bg-stone-800/90 p-4 rounded-2xl border border-slate-200/70 dark:border-amber-400/25 text-xs sm:text-sm">
                    <a href="https://wa.me/917550210447" target="_blank" rel="noopener noreferrer" className="font-bold text-white hover:opacity-90 flex items-center gap-2 bg-[#25D366] px-4 py-2 rounded-xl shadow-sm transition-all active:scale-95">
                      <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32" width="18" height="18" fill="white">
                        <path d="M16 0C7.164 0 0 7.163 0 16c0 2.822.737 5.469 2.027 7.77L0 32l8.479-2.001A15.93 15.93 0 0 0 16 32c8.836 0 16-7.163 16-16S24.836 0 16 0zm0 29.333a13.27 13.27 0 0 1-6.784-1.856l-.486-.29-5.033 1.187 1.21-4.908-.317-.502A13.247 13.247 0 0 1 2.667 16C2.667 8.636 8.636 2.667 16 2.667S29.333 8.636 29.333 16 23.364 29.333 16 29.333zm7.258-9.907c-.398-.2-2.355-1.162-2.72-1.294-.365-.133-.63-.2-.895.2-.265.398-1.027 1.294-1.26 1.56-.232.265-.464.299-.862.1-.398-.2-1.681-.62-3.202-1.977-1.183-1.056-1.982-2.36-2.214-2.758-.232-.398-.025-.613.175-.812.18-.179.398-.464.597-.696.2-.232.265-.398.398-.663.133-.265.066-.497-.033-.696-.1-.2-.895-2.16-1.227-2.958-.323-.776-.65-.671-.895-.683l-.763-.013c-.265 0-.696.1-1.06.497-.365.398-1.393 1.361-1.393 3.32 0 1.958 1.426 3.851 1.626 4.116.2.265 2.807 4.285 6.802 6.01.951.41 1.693.655 2.271.839.954.304 1.822.261 2.509.158.765-.114 2.355-.963 2.686-1.893.332-.93.332-1.727.232-1.893-.099-.166-.364-.265-.762-.464z"/>
                      </svg>
                      +91 7550210447
                    </a>
                    <a href="mailto:vinnavarbrand@gmail.com" className="font-semibold text-slate-700 dark:text-amber-200/90 hover:text-emerald-700 dark:hover:text-amber-300 flex items-center gap-1.5 bg-white dark:bg-stone-900 px-4 py-2 rounded-xl border border-slate-200 dark:border-amber-400/25 shadow-xs">
                      ✉️ vinnavarbrand@gmail.com
                    </a>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        const footerEl = document.getElementById("footer") || document.querySelector("footer");
                        if (footerEl) {
                          footerEl.scrollIntoView({ behavior: "smooth" });
                        } else {
                          window.scrollTo({ top: document.body.scrollHeight, behavior: "smooth" });
                        }
                      }}
                      className="px-6 py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs rounded-full shadow-md shadow-emerald-700/20 transition-all active:scale-95 flex items-center gap-2"
                    >
                      <span>👇</span> View Owner & Store Details in Footer
                    </button>

                    <button
                      type="button"
                      className="px-6 py-2.5 bg-slate-100 dark:bg-stone-800 hover:bg-slate-200 dark:hover:bg-stone-700 text-slate-700 dark:text-amber-100 font-bold text-xs rounded-full transition-all active:scale-95 border border-transparent dark:border-amber-400/20"
                      onClick={() => { setSelectedCategoryId(null); setSearchTerm(""); }}
                    >
                      View All Categories
                    </button>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 lg:gap-7">
                  {filteredProducts.map((product) => {
                    const currentVariant = selectedVariants[product.id] || product.variants?.[0];
                    const imgUrl = getImageUrl(product.imageUrl);

                    return (
                      <div
                        key={product.id}
                        className="group relative bg-white dark:bg-stone-900/85 rounded-3xl p-5 sm:p-6 border border-slate-200/80 dark:border-amber-400/20 shadow-sm hover:shadow-xl hover:-translate-y-1.5 transition-all duration-300 flex flex-col justify-between h-full backdrop-blur-xs"
                      >
                        <div className="space-y-3.5">
                          {/* Image Container & Badges (Matches Homepage Product Card) */}
                          <div className="aesthetic-image-stage relative rounded-2xl p-5 h-56 sm:h-64 flex items-center justify-center overflow-hidden">
                            {product.featured && (
                              <span className="absolute top-3.5 left-3.5 z-10 px-3 py-1 rounded-full text-[10px] font-black bg-gradient-to-r from-emerald-600 to-emerald-500 text-white uppercase tracking-wider shadow-sm">
                                {t("featured_badge", "Featured")}
                              </span>
                            )}
                            <button
                              className="absolute top-3.5 right-3.5 z-10 w-9 h-9 rounded-full bg-white/95 dark:bg-stone-800/90 backdrop-blur-md shadow-sm border border-slate-200/70 dark:border-amber-400/25 flex items-center justify-center text-slate-400 hover:text-red-500 hover:scale-110 transition-all cursor-pointer"
                              title="Add to Wishlist"
                              onClick={() => handleToggleWishlist(product)}
                            >
                              ❤️
                            </button>

                            <Link to={`/product/${product.slug}`} className="w-full h-full flex items-center justify-center">
                              <img
                                src={imgUrl}
                                alt={product.nameTranslations?.[currentLang] || product.name}
                                loading="lazy"
                                decoding="async"
                                className="max-h-full max-w-full object-contain group-hover:scale-110 transition-transform duration-500"
                                onError={(e) => {
                                  e.target.onerror = null;
                                  e.target.src = "/media/placeholder.png";
                                }}
                              />
                            </Link>
                          </div>

                          {/* Details */}
                          <div>
                            <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-extrabold text-emerald-800 dark:text-emerald-300 bg-emerald-50/90 dark:bg-emerald-950/60 border border-emerald-200/70 dark:border-emerald-700/50 uppercase tracking-wider">
                              {product.category?.nameTranslations?.[currentLang] || product.category?.name || "Organic Staples"}
                            </span>
                            <h3 className="font-extrabold text-slate-900 dark:text-amber-100 text-base sm:text-lg mt-1.5 truncate group-hover:text-emerald-700 dark:group-hover:text-amber-300 transition-colors leading-snug">
                              <Link to={`/product/${product.slug}`}>
                                {product.nameTranslations?.[currentLang] || product.name}
                              </Link>
                            </h3>
                            <p className="text-xs sm:text-sm text-slate-500 dark:text-amber-200/70 mt-1 line-clamp-2 leading-relaxed">
                              {product.descriptionTranslations?.[currentLang] || product.shortDescription}
                            </p>
                          </div>

                          {/* Variant Selector (Weight Badges) */}
                          {product.variants && product.variants.length > 0 && (
                            <div className="space-y-1.5 mt-2">
                              <label className="block text-[11px] font-bold text-slate-400 dark:text-amber-200/90 uppercase tracking-wider">
                                {t("weight", "WEIGHT / VARIANT:")}
                              </label>
                              <div className="flex flex-wrap gap-2 pt-0.5">
                                {product.variants.map((v) => {
                                  const isSelected = currentVariant?.id === v.id;
                                  const vPrice = v.discountPrice || v.price || 0;
                                  const vUsp = calculateUSP(vPrice, v.variantName);
                                  return (
                                    <button
                                      key={v.id}
                                      type="button"
                                      onClick={() => handleVariantChange(product.id, v.id)}
                                      title={vUsp ? `${v.variantName} ${vUsp}` : v.variantName}
                                      className={`px-3 py-1.5 rounded-full text-xs font-bold transition-all border d-inline-flex align-items-center gap-1 cursor-pointer ${
                                        isSelected
                                          ? "bg-gradient-to-r from-emerald-800 to-emerald-700 text-white border-emerald-800 shadow-sm scale-105"
                                          : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-emerald-50 hover:border-emerald-300 dark:bg-stone-800/90 dark:text-amber-100 dark:border-amber-400/25 dark:hover:bg-stone-700"
                                      }`}
                                    >
                                      <span>{v.variantName}</span>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>
                          )}
                        </div>

                        {/* Price & Add Button with Dynamic Unit Selling Price (USP) */}
                        {(() => {
                          const activePrice = currentVariant?.discountPrice || currentVariant?.price || 0;
                          const activeUsp = calculateUSP(activePrice, currentVariant?.variantName);
                          const hasDiscount = currentVariant?.discountPrice && currentVariant.price > currentVariant.discountPrice;

                          return (
                            <div className="flex items-center justify-between mt-6 pt-5 border-t border-slate-100 dark:border-amber-400/20">
                              <div className="flex flex-col">
                                <div className="flex items-baseline flex-wrap gap-2">
                                  <span className="text-xl sm:text-2xl font-black text-slate-900 dark:text-amber-400 tracking-tight">
                                    ₹{activePrice.toLocaleString('en-IN')}
                                  </span>
                                  {hasDiscount && (
                                    <span className="text-xs sm:text-sm text-slate-400 dark:text-stone-400 line-through font-medium">
                                      ₹{currentVariant.price.toLocaleString('en-IN')}
                                    </span>
                                  )}
                                </div>
                                {/* Unit Selling Price */}
                                {activeUsp && (
                                  <div className="text-xs sm:text-sm text-slate-600 dark:text-emerald-300 font-semibold leading-tight mt-0.5">
                                    {activeUsp}
                                  </div>
                                )}
                                {hasDiscount && (
                                  <div className="mt-1">
                                    <span className="text-[10px] sm:text-xs font-bold text-red-600 bg-red-50 border border-red-100 dark:bg-red-950/60 dark:text-red-300 dark:border-red-800/60 px-2 py-0.5 rounded-md inline-flex items-center">
                                      <i className="fa fa-arrow-down mr-1 text-[8px]"></i>
                                      {Math.round(((currentVariant.price - currentVariant.discountPrice) / currentVariant.price) * 100)}% OFF
                                    </span>
                                  </div>
                                )}
                              </div>
                              <button
                                type="button"
                                className="aesthetic-add-btn px-5 sm:px-6 py-2.5 rounded-full text-xs font-black text-white flex items-center gap-1.5 cursor-pointer active:scale-95 transition-all"
                                onClick={() => handleAddToCart(product)}
                              >
                                <i className="fa fa-shopping-cart text-[11px]"></i>
                                <span>+ Add</span>
                              </button>
                            </div>
                          );
                        })()}
                      </div>
                    );
                  })}
                </div>
              )}

              <p className="text-[10px] sm:text-xs text-slate-400 dark:text-stone-500 italic text-center pt-2">
                Disclaimer: Photos are for illustration purposes only. Actual product or results may vary.
              </p>

            </div>

          </div>
        </div>
      )}

      {/* Mobile Categories Slide-Out Drawer */}
      {mobileCategoryOpen && (
        <div className="lg:hidden fixed inset-0 z-50 flex">
          {/* Backdrop */}
          <div
            className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs animate-backdrop-in"
            onClick={() => setMobileCategoryOpen(false)}
          />

          {/* Drawer Panel */}
          <div className="relative w-full max-w-xs sm:max-w-sm bg-white dark:bg-stone-900 h-full shadow-2xl flex flex-col z-10 animate-drawer-in">
            {/* Drawer Header */}
            <div className="p-4 sm:p-5 border-b border-slate-100 dark:border-stone-800 flex items-center justify-between bg-emerald-800 text-white">
              <div className="flex items-center gap-2.5">
                <span className="text-xl">📂</span>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base leading-tight">
                    {t("categories", "Categories")}
                  </h3>
                  <p className="text-[10px] text-emerald-200">
                    {activeCategories.length} {t("organic_categories", "Categories available")}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileCategoryOpen(false)}
                className="w-8 h-8 rounded-full bg-white/15 hover:bg-white/25 flex items-center justify-center text-white text-sm font-bold transition-all active:scale-90 cursor-pointer"
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Search Input inside Mobile Drawer */}
            <div className="p-3.5 border-b border-slate-100 dark:border-stone-800 bg-slate-50 dark:bg-stone-800/50">
              <div className="relative">
                <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs">🔍</span>
                <input
                  type="text"
                  className="w-full pl-8 pr-8 py-2 bg-white dark:bg-stone-900 border border-slate-200 dark:border-stone-700 rounded-xl text-slate-900 dark:text-amber-100 text-xs font-medium focus:ring-2 focus:ring-emerald-500 outline-none"
                  placeholder={t("search_placeholder", "Search products...")}
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                />
                {searchTerm && (
                  <button
                    type="button"
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs"
                    onClick={() => setSearchTerm("")}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Categories List */}
            <div className="flex-1 overflow-y-auto p-3.5 space-y-1.5 scrollbar-thin">
              <button
                type="button"
                className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-between ${
                  selectedCategoryId === null
                    ? "bg-emerald-700 text-white shadow-md shadow-emerald-700/20"
                    : "text-slate-700 dark:text-amber-100 hover:bg-emerald-50 dark:hover:bg-stone-800 hover:text-emerald-700"
                }`}
                onClick={() => {
                  setSelectedCategoryId(null);
                  setMobileCategoryOpen(false);
                }}
              >
                <span className="flex items-center gap-2">
                  <span>🌱</span>
                  <span>{t("all_categories", "All Categories")}</span>
                </span>
                {selectedCategoryId === null && (
                  <span className="text-xs">✓</span>
                )}
              </button>

              {activeCategories.map((cat) => {
                const isSelected = selectedCategoryId === cat.id;
                const catName = cat.nameTranslations?.[currentLang] || cat.name;
                return (
                  <button
                    type="button"
                    key={cat.id}
                    className={`w-full text-left px-4 py-3 rounded-2xl text-xs font-bold transition-all flex items-center justify-between ${
                      isSelected
                        ? "bg-emerald-700 text-white shadow-md shadow-emerald-700/20"
                        : "text-slate-700 dark:text-amber-100 hover:bg-emerald-50 dark:hover:bg-stone-800 hover:text-emerald-700"
                    }`}
                    onClick={() => {
                      setSelectedCategoryId(cat.id);
                      setMobileCategoryOpen(false);
                    }}
                  >
                    <span className="truncate pr-2">{catName}</span>
                    {isSelected && (
                      <span className="text-xs shrink-0">✓</span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* Drawer Footer */}
            <div className="p-3.5 border-t border-slate-100 dark:border-stone-800 bg-slate-50 dark:bg-stone-900 flex items-center gap-2">
              {selectedCategoryId !== null && (
                <button
                  type="button"
                  onClick={() => {
                    setSelectedCategoryId(null);
                    setMobileCategoryOpen(false);
                  }}
                  className="flex-1 py-2 text-xs font-bold text-slate-700 dark:text-amber-200 bg-white dark:bg-stone-800 border border-slate-200 dark:border-stone-700 rounded-xl hover:bg-slate-100"
                >
                  Reset Filter
                </button>
              )}
              <button
                type="button"
                onClick={() => setMobileCategoryOpen(false)}
                className="flex-1 py-2 text-xs font-bold text-white bg-emerald-700 hover:bg-emerald-800 rounded-xl shadow-sm"
              >
                View Products ({filteredProducts.length})
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Product;
