import React, { useState } from "react";
import Swal from "sweetalert2";
import { API_BASE_URL, getImageUrl } from "../../services/api";

const AdminProducts = ({ products, categories, loadData }) => {
    const [showProductModal, setShowProductModal] = useState(false);
    const [editingProductId, setEditingProductId] = useState(null);
    const [uploadingImage, setUploadingImage] = useState(false);
    const [uploadingVideo, setUploadingVideo] = useState(false);
    const [productDisplayOrderInputs, setProductDisplayOrderInputs] = useState({});
    const [draggedImageIndex, setDraggedImageIndex] = useState(null);
    const [dragOverImageIndex, setDragOverImageIndex] = useState(null);

    const [productForm, setProductForm] = useState({
        name: "",
        slug: "",
        hsnCode: "1006",
        categoryId: "",
        displayOrder: 0,
        shortDescription: "",
        fullDescription: "",
        benefits: "",
        imageUrl: "",
        imageUrls: [],
        videoUrl: "",
        featured: false,
        active: true,
        nameTranslations: { ta: "", hi: "", te: "", kn: "", ml: "", mr: "", bn: "", pa: "" },
        descriptionTranslations: { ta: "", hi: "", te: "", kn: "", ml: "", mr: "", bn: "", pa: "" },
        variants: [
            { variantName: "500g", price: "", discountPrice: "" },
            { variantName: "2kg", price: "", discountPrice: "" },
            { variantName: "5kg", price: "", discountPrice: "" }
        ]
    });

    const handleProductDisplayOrderUpdate = async (productId, orderVal) => {
        const val = parseInt(orderVal);
        if (isNaN(val)) return;
        try {
            const res = await fetch(`${API_BASE_URL}/admin/products/${productId}/display-order?displayOrder=${val}`, {
                method: "PUT"
            });
            if (res.ok) {
                Swal.fire({ icon: "success", title: "Product Order Number Saved 🔢", timer: 1000, showConfirmButton: false });
                loadData();
            } else {
                Swal.fire("Error", "Failed to save product order number", "error");
            }
        } catch (err) {
            Swal.fire("Error", "Failed to update display order", "error");
        }
    };

    const resetProductForm = () => {
        setEditingProductId(null);
        setDraggedImageIndex(null);
        setDragOverImageIndex(null);
        setProductForm({
            name: "",
            slug: "",
            hsnCode: "1006",
            categoryId: "",
            displayOrder: 0,
            shortDescription: "",
            fullDescription: "",
            benefits: "",
            imageUrl: "",
            imageUrls: [],
            videoUrl: "",
            featured: false,
            active: true,
            nameTranslations: { ta: "", hi: "", te: "", kn: "", ml: "", mr: "", bn: "", pa: "" },
            descriptionTranslations: { ta: "", hi: "", te: "", kn: "", ml: "", mr: "", bn: "", pa: "" },
            variants: [
                { variantName: "500g", price: "", discountPrice: "" },
                { variantName: "2kg", price: "", discountPrice: "" },
                { variantName: "5kg", price: "", discountPrice: "" }
            ]
        });
    };

    const handleEditProduct = (prod) => {
        setEditingProductId(prod.id);
        setDraggedImageIndex(null);
        setDragOverImageIndex(null);
        let initialImages = (Array.isArray(prod.imageUrls) && prod.imageUrls.length > 0)
            ? [...prod.imageUrls]
            : (prod.imageUrl ? [prod.imageUrl] : []);

        if (prod.imageUrl && !initialImages.includes(prod.imageUrl)) {
            initialImages.unshift(prod.imageUrl);
        }

        const rawVariants = Array.isArray(prod.variants) && prod.variants.length > 0
            ? prod.variants.map((v) => ({
                variantName: v.variantName || "",
                price: v.price != null ? v.price.toString() : "",
                discountPrice: v.discountPrice != null ? v.discountPrice.toString() : ""
            }))
            : [];

        const defaultNames = ["500g", "2kg", "5kg"];
        while (rawVariants.length < 3) {
            const existingNames = rawVariants.map((v) => (v.variantName || "").toLowerCase().replace(/\s+/g, ""));
            const unusedDefault = defaultNames.find((d) => !existingNames.includes(d.toLowerCase().replace(/\s+/g, ""))) || defaultNames[rawVariants.length] || "";
            rawVariants.push({
                variantName: unusedDefault,
                price: "",
                discountPrice: ""
            });
        }

        setProductForm({
            name: prod.name || "",
            slug: prod.slug || "",
            hsnCode: prod.hsnCode || "1006",
            categoryId: prod.category?.id || "",
            displayOrder: prod.displayOrder != null ? prod.displayOrder : 0,
            shortDescription: prod.shortDescription || "",
            fullDescription: prod.fullDescription || "",
            benefits: prod.benefits || "",
            imageUrl: prod.imageUrl || (initialImages[0] || ""),
            imageUrls: initialImages,
            videoUrl: prod.videoUrl || "",
            featured: prod.featured || false,
            active: prod.active || true,
            nameTranslations: prod.nameTranslations || { ta: "", hi: "", te: "", kn: "", ml: "", mr: "", bn: "", pa: "" },
            descriptionTranslations: prod.descriptionTranslations || { ta: "", hi: "", te: "", kn: "", ml: "", mr: "", bn: "", pa: "" },
            variants: rawVariants
        });
        setShowProductModal(true);
    };

    const handleDeleteProduct = async (id) => {
        const result = await Swal.fire({
            title: "Are you sure?",
            text: "This product will be removed from your catalog.",
            icon: "warning",
            showCancelButton: true,
            confirmButtonText: "Yes, delete it!"
        });

        if (result.isConfirmed) {
            try {
                const res = await fetch(`${API_BASE_URL}/admin/products/${id}`, { method: "DELETE" });
                if (res.ok) {
                    Swal.fire("Deleted!", "Product has been deleted.", "success");
                    loadData();
                }
            } catch (err) {
                Swal.fire("Error", "Failed to delete product.", "error");
            }
        }
    };

    const handleQuickImageUpload = async (productId, file) => {
        if (!file) return;
        const formData = new FormData();
        formData.append("file", file);

        try {
            const res = await fetch(`${API_BASE_URL}/admin/products/upload-image`, {
                method: "POST",
                body: formData
            });

            if (res.ok) {
                const data = await res.json();
                const prod = products.find((p) => p.id === productId);
                if (prod) {
                    const payload = {
                        name: prod.name,
                        slug: prod.slug,
                        categoryId: prod.category?.id,
                        shortDescription: prod.shortDescription,
                        fullDescription: prod.fullDescription,
                        benefits: prod.benefits,
                        imageUrl: data.imageUrl,
                        featured: prod.featured,
                        active: prod.active,
                        variants: prod.variants
                    };
                    await fetch(`${API_BASE_URL}/admin/products/${productId}`, {
                        method: "PUT",
                        headers: { "Content-Type": "application/json" },
                        body: JSON.stringify(payload)
                    });
                    Swal.fire({ icon: "success", title: "Product Photo Updated", timer: 1200, showConfirmButton: false });
                    loadData();
                }
            }
        } catch (err) {
            Swal.fire("Error", "Failed to update product photo", "error");
        }
    };

    const handleMultiImageUpload = async (e) => {
        const files = Array.from(e.target.files || []);
        if (files.length === 0) return;

        const maxImageSize = 1 * 1024 * 1024;
        const validFiles = [];
        const oversizedFiles = [];

        files.forEach((file) => {
            if (file.size > maxImageSize) {
                oversizedFiles.push(file.name);
            } else {
                validFiles.push(file);
            }
        });

        if (oversizedFiles.length > 0) {
            Swal.fire({
                icon: "warning",
                title: "File Limit Exceeded",
                html: `The following image(s) exceed the <b>1 MB</b> limit and were skipped:<br/><small>${oversizedFiles.join(", ")}</small>`
            });
        }

        if (validFiles.length === 0) return;

        const formData = new FormData();
        validFiles.forEach((file) => formData.append("files", file));

        setUploadingImage(true);
        try {
            const res = await fetch(`${API_BASE_URL}/admin/products/upload-images`, {
                method: "POST",
                body: formData
            });

            if (res.ok) {
                const data = await res.json();
                const uploadedUrls = data.imageUrls || [];
                setProductForm((prev) => {
                    const newImages = [...(prev.imageUrls || []), ...uploadedUrls];
                    const primary = prev.imageUrl || newImages[0] || "";
                    return {
                        ...prev,
                        imageUrl: primary,
                        imageUrls: newImages
                    };
                });
                Swal.fire({ icon: "success", title: `${uploadedUrls.length} Image(s) Uploaded`, timer: 1200, showConfirmButton: false });
            } else {
                const errData = await res.json().catch(() => ({}));
                Swal.fire({ icon: "error", title: "Upload Failed", text: errData.error || "Failed to upload images" });
            }
        } catch (err) {
            Swal.fire({ icon: "error", title: "Upload Error" });
        } finally {
            setUploadingImage(false);
        }
    };

    const handleVideoUpload = async (e) => {
        const file = e.target.files[0];
        if (!file) return;

        const maxVideoSize = 10 * 1024 * 1024;
        if (file.size > maxVideoSize) {
            Swal.fire({
                icon: "warning",
                title: "Video Too Large",
                text: `Video file '${file.name}' (${(file.size / (1024 * 1024)).toFixed(2)} MB) exceeds the 10 MB limit.`
            });
            return;
        }

        const formData = new FormData();
        formData.append("file", file);

        setUploadingVideo(true);
        try {
            const res = await fetch(`${API_BASE_URL}/admin/products/upload-video`, {
                method: "POST",
                body: formData
            });

            if (res.ok) {
                const data = await res.json();
                setProductForm((prev) => ({ ...prev, videoUrl: data.videoUrl }));
                Swal.fire({ icon: "success", title: "Video Uploaded", timer: 1200, showConfirmButton: false });
            } else {
                const errData = await res.json().catch(() => ({}));
                Swal.fire({ icon: "error", title: "Video Upload Failed", text: errData.error || "Failed to upload video" });
            }
        } catch (err) {
            Swal.fire({ icon: "error", title: "Video Upload Error" });
        } finally {
            setUploadingVideo(false);
        }
    };

    const handleReorderImage = (fromIndex, toIndex) => {
        if (fromIndex === toIndex || fromIndex < 0 || toIndex < 0) return;
        setProductForm((prev) => {
            const list = [...(prev.imageUrls || [])];
            if (fromIndex >= list.length || toIndex >= list.length) return prev;
            const [movedItem] = list.splice(fromIndex, 1);
            list.splice(toIndex, 0, movedItem);
            return {
                ...prev,
                imageUrls: list,
                imageUrl: list[0] || ""
            };
        });
    };

    const handleImageDragStart = (e, index) => {
        try {
            e.dataTransfer.effectAllowed = "move";
            e.dataTransfer.setData("text/plain", index.toString());
        } catch (err) {}
        setDraggedImageIndex(index);
    };

    const handleImageDragOver = (e, index) => {
        e.preventDefault();
        try {
            e.dataTransfer.dropEffect = "move";
        } catch (err) {}
        if (dragOverImageIndex !== index) {
            setDragOverImageIndex(index);
        }
    };

    const handleImageDragEnter = (e, index) => {
        e.preventDefault();
        if (dragOverImageIndex !== index) {
            setDragOverImageIndex(index);
        }
    };

    const handleImageDragLeave = (e, index) => {
        if (dragOverImageIndex === index) {
            setDragOverImageIndex(null);
        }
    };

    const handleImageDrop = (e, targetIndex) => {
        e.preventDefault();
        let sourceIndex = draggedImageIndex;
        if (sourceIndex == null) {
            try {
                const dataVal = e.dataTransfer.getData("text/plain");
                sourceIndex = parseInt(dataVal, 10);
            } catch (err) {}
        }
        if (sourceIndex != null && !isNaN(sourceIndex) && sourceIndex !== targetIndex) {
            handleReorderImage(sourceIndex, targetIndex);
        }
        setDraggedImageIndex(null);
        setDragOverImageIndex(null);
    };

    const handleImageDragEnd = () => {
        setDraggedImageIndex(null);
        setDragOverImageIndex(null);
    };

    const handleMoveImageLeft = (index) => {
        if (index > 0) {
            handleReorderImage(index, index - 1);
        }
    };

    const handleMoveImageRight = (index) => {
        const total = (productForm.imageUrls || []).length;
        if (index < total - 1) {
            handleReorderImage(index, index + 1);
        }
    };

    const handleSetPrimaryImage = (url) => {
        setProductForm((prev) => {
            const list = (prev.imageUrls || []).filter((u) => u !== url);
            const reordered = [url, ...list];
            return {
                ...prev,
                imageUrl: url,
                imageUrls: reordered
            };
        });
    };

    const handleRemoveImage = (index) => {
        setProductForm((prev) => {
            const currentList = (prev.imageUrls && prev.imageUrls.length > 0)
                ? prev.imageUrls
                : (prev.imageUrl ? [prev.imageUrl] : []);
            const updatedImages = currentList.filter((_, i) => i !== index);
            let updatedPrimary = prev.imageUrl;
            if (!updatedImages.includes(updatedPrimary)) {
                updatedPrimary = updatedImages[0] || "";
            }
            return {
                ...prev,
                imageUrl: updatedPrimary,
                imageUrls: updatedImages
            };
        });
    };

    const handleRemoveVideo = () => {
        setProductForm((prev) => ({ ...prev, videoUrl: "" }));
    };

    const handleAddVariant = () => {
        setProductForm((prev) => ({
            ...prev,
            variants: [
                ...(prev.variants || []),
                { variantName: "", price: "", discountPrice: "" }
            ]
        }));
    };

    const handleRemoveVariant = (index) => {
        if ((productForm.variants || []).length <= 1) {
            Swal.fire({ icon: "info", title: "Minimum 1 Variant Required", text: "A product must have at least one variant size/price." });
            return;
        }
        setProductForm((prev) => ({
            ...prev,
            variants: (prev.variants || []).filter((_, i) => i !== index)
        }));
    };

    const handleSaveProduct = async (e) => {
        e.preventDefault();

        const primaryImg = productForm.imageUrl || (productForm.imageUrls?.[0] || "");
        const payload = {
            name: productForm.name,
            slug: productForm.slug,
            hsnCode: productForm.hsnCode || "1006",
            categoryId: productForm.categoryId ? parseInt(productForm.categoryId) : null,
            displayOrder: parseInt(productForm.displayOrder) || 0,
            shortDescription: productForm.shortDescription,
            fullDescription: productForm.fullDescription,
            benefits: productForm.benefits,
            imageUrl: primaryImg,
            imageUrls: productForm.imageUrls || [],
            videoUrl: productForm.videoUrl || "",
            featured: productForm.featured,
            active: productForm.active,
            nameTranslations: productForm.nameTranslations || {},
            descriptionTranslations: productForm.descriptionTranslations || {},
            variants: (productForm.variants || [])
                .map((v, idx) => ({
                    variantName: v.variantName?.trim() || "",
                    price: (v.price !== null && v.price !== "" && !isNaN(v.price)) ? parseFloat(v.price) : null,
                    discountPrice: (v.discountPrice !== null && v.discountPrice !== "" && !isNaN(v.discountPrice)) ? parseFloat(v.discountPrice) : null,
                    isDefault: idx === 0
                }))
                .filter((v, idx) => idx === 0 || (v.variantName !== "" || v.price !== null))
        };

        const url = editingProductId
            ? `${API_BASE_URL}/admin/products/${editingProductId}`
            : `${API_BASE_URL}/admin/products`;

        const method = editingProductId ? "PUT" : "POST";

        try {
            const res = await fetch(url, {
                method: method,
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(payload)
            });

            if (res.ok) {
                Swal.fire({
                    icon: "success",
                    title: editingProductId ? "Product Updated" : "Product Created",
                    timer: 1500,
                    showConfirmButton: false
                });
                setShowProductModal(false);
                resetProductForm();
                loadData();
            } else {
                const errData = await res.json().catch(() => ({}));
                Swal.fire({ icon: "error", title: "Save Failed", text: errData.message || errData.error || "Failed to save product" });
            }
        } catch (err) {
            Swal.fire({ icon: "error", title: "Server Error", text: err.message || "Could not connect to backend server" });
        }
    };

    const [searchQuery, setSearchQuery] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [statusFilter, setStatusFilter] = useState("ALL");
    const [sortField, setSortField] = useState("displayOrder");
    const [sortDirection, setSortDirection] = useState("asc");

    const handleSort = (field) => {
        if (sortField === field) {
            setSortDirection((prev) => (prev === "asc" ? "desc" : "asc"));
        } else {
            setSortField(field);
            setSortDirection("asc");
        }
    };

    const renderSortIcon = (field) => {
        if (sortField !== field) {
            return <span className="text-slate-300 ml-1 text-xs">↕</span>;
        }
        return <span className="text-emerald-600 ml-1 text-xs font-bold">{sortDirection === "asc" ? "▲" : "▼"}</span>;
    };

    const filteredProducts = products.filter((p) => {
        const q = searchQuery.toLowerCase().trim();
        const matchesSearch = !q || (
            (p.name && p.name.toLowerCase().includes(q)) ||
            (p.hsnCode && p.hsnCode.toLowerCase().includes(q)) ||
            (p.category?.name && p.category.name.toLowerCase().includes(q)) ||
            (p.shortDescription && p.shortDescription.toLowerCase().includes(q)) ||
            (p.variants && p.variants.some((v) => (v.variantName && v.variantName.toLowerCase().includes(q)) || (v.price != null && v.price.toString().includes(q)) || (v.discountPrice != null && v.discountPrice.toString().includes(q))))
        );
        const matchesCategory = !categoryFilter || (p.category?.id?.toString() === categoryFilter.toString());
        const matchesStatus = statusFilter === "ALL" || (statusFilter === "ACTIVE" ? p.active : !p.active);
        return matchesSearch && matchesCategory && matchesStatus;
    });

    const sortedProducts = [...filteredProducts].sort((a, b) => {
        let valA, valB;
        if (sortField === "displayOrder") {
            valA = a.displayOrder != null ? a.displayOrder : 9999;
            valB = b.displayOrder != null ? b.displayOrder : 9999;
        } else if (sortField === "name") {
            valA = (a.name || "").toLowerCase();
            valB = (b.name || "").toLowerCase();
        } else if (sortField === "hsnCode") {
            valA = (a.hsnCode || "").toLowerCase();
            valB = (b.hsnCode || "").toLowerCase();
        } else if (sortField === "category") {
            valA = (a.category?.name || "").toLowerCase();
            valB = (b.category?.name || "").toLowerCase();
        } else if (sortField === "price") {
            const pA = a.variants?.[0]?.discountPrice != null && a.variants?.[0]?.discountPrice !== "" ? a.variants[0].discountPrice : (a.variants?.[0]?.price || 0);
            const pB = b.variants?.[0]?.discountPrice != null && b.variants?.[0]?.discountPrice !== "" ? b.variants[0].discountPrice : (b.variants?.[0]?.price || 0);
            valA = Number(pA) || 0;
            valB = Number(pB) || 0;
        } else if (sortField === "status") {
            valA = a.active ? 1 : 0;
            valB = b.active ? 1 : 0;
        } else {
            valA = a.id;
            valB = b.id;
        }

        if (valA < valB) return sortDirection === "asc" ? -1 : 1;
        if (valA > valB) return sortDirection === "asc" ? 1 : -1;
        return a.id - b.id;
    });

    return (
        <div className="space-y-5">
            {/* Header section */}
            <div className="flex flex-wrap items-center justify-between gap-4 pb-2 border-b border-slate-200">
                <div className="flex items-center gap-3">
                    <div>
                        <h2 className="text-2xl font-extrabold text-slate-900 flex items-center gap-2">
                            <span>📦</span> Product Catalog CRUD
                        </h2>
                        <p className="text-xs text-slate-500 font-medium mt-0.5">Manage organic food products, sequence order, prices, and media</p>
                    </div>
                    <span className="bg-emerald-500/10 text-emerald-700 border border-emerald-500/20 text-xs font-bold px-3 py-1 rounded-full font-mono">
                        Total: {products.length}
                    </span>
                </div>
                <button
                    className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-sm px-4 py-2.5 rounded-xl shadow-sm hover:shadow-emerald-950/20 transition-all duration-150 flex items-center gap-2"
                    onClick={() => {
                        resetProductForm();
                        setProductForm((prev) => ({ ...prev, displayOrder: (products.length + 1) * 10 }));
                        setShowProductModal(true);
                    }}
                >
                    <span>+</span> Add New Organic Product
                </button>
            </div>

            {/* Search and Filters Bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
                <div className="flex flex-wrap items-center gap-2.5 flex-1 min-w-[280px]">
                    {/* Search input with icon & clear button */}
                    <div className="relative flex-1 min-w-[220px]">
                        <span className="absolute inset-y-0 left-0 flex items-center pl-3 pointer-events-none text-slate-400 text-sm">
                            🔍
                        </span>
                        <input
                            type="text"
                            className="w-full pl-9 pr-8 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 placeholder-slate-400 focus:outline-hidden focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                            placeholder="Search products by name, HSN, category, variant, price..."
                            value={searchQuery}
                            onChange={(e) => setSearchQuery(e.target.value)}
                        />
                        {searchQuery && (
                            <button
                                type="button"
                                className="absolute inset-y-0 right-0 flex items-center pr-2.5 text-slate-400 hover:text-slate-600 font-bold text-xs"
                                onClick={() => setSearchQuery("")}
                                title="Clear search"
                            >
                                ✕
                            </button>
                        )}
                    </div>

                    {/* Category Filter Dropdown */}
                    <select
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        value={categoryFilter}
                        onChange={(e) => setCategoryFilter(e.target.value)}
                    >
                        <option value="">📁 All Categories</option>
                        {categories.map((c) => (
                            <option key={c.id} value={c.id}>
                                {c.name}
                            </option>
                        ))}
                    </select>

                    {/* Status Filter */}
                    <select
                        className="px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-bold text-slate-700 focus:ring-2 focus:ring-emerald-500 cursor-pointer"
                        value={statusFilter}
                        onChange={(e) => setStatusFilter(e.target.value)}
                    >
                        <option value="ALL">All Status</option>
                        <option value="ACTIVE">🟢 Active Only</option>
                        <option value="INACTIVE">⚪ Inactive Only</option>
                    </select>
                </div>

                <div className="flex items-center gap-2 text-xs font-mono text-slate-500">
                    <span>
                        Showing <strong className="text-emerald-700 font-bold">{sortedProducts.length}</strong> of {products.length} products
                    </span>
                    {(searchQuery || categoryFilter || statusFilter !== "ALL") && (
                        <button
                            type="button"
                            className="text-xs text-rose-600 hover:text-rose-700 font-bold underline ml-1 cursor-pointer"
                            onClick={() => {
                                setSearchQuery("");
                                setCategoryFilter("");
                                setStatusFilter("ALL");
                            }}
                        >
                            Reset Filters
                        </button>
                    )}
                </div>
            </div>

            {/* Product Table */}
            <div className="bg-white rounded-2xl shadow-sm border border-slate-200/80 overflow-hidden">
                <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                        <thead>
                            <tr className="bg-slate-50 border-b border-slate-200 text-slate-700 text-xs font-bold font-mono uppercase tracking-wider select-none">
                                <th
                                    className="py-3.5 px-4 w-28 text-center cursor-pointer hover:bg-slate-100 transition-colors"
                                    onClick={() => handleSort("displayOrder")}
                                    title="Sort by Order Number"
                                >
                                    <span className="inline-flex items-center justify-center gap-1">Order # {renderSortIcon("displayOrder")}</span>
                                </th>
                                <th className="py-3.5 px-4 text-center">Image</th>
                                <th
                                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                                    onClick={() => handleSort("name")}
                                    title="Sort by Product Name"
                                >
                                    <span className="inline-flex items-center gap-1">Product Name {renderSortIcon("name")}</span>
                                </th>
                                <th
                                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                                    onClick={() => handleSort("hsnCode")}
                                    title="Sort by HSN Code"
                                >
                                    <span className="inline-flex items-center gap-1">HSN Code {renderSortIcon("hsnCode")}</span>
                                </th>
                                <th
                                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                                    onClick={() => handleSort("category")}
                                    title="Sort by Category"
                                >
                                    <span className="inline-flex items-center gap-1">Category {renderSortIcon("category")}</span>
                                </th>
                                <th
                                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                                    onClick={() => handleSort("price")}
                                    title="Sort by Price"
                                >
                                    <span className="inline-flex items-center gap-1">Variant / Price {renderSortIcon("price")}</span>
                                </th>
                                <th
                                    className="py-3.5 px-4 cursor-pointer hover:bg-slate-100 transition-colors"
                                    onClick={() => handleSort("status")}
                                    title="Sort by Status"
                                >
                                    <span className="inline-flex items-center gap-1">Status {renderSortIcon("status")}</span>
                                </th>
                                <th className="py-3.5 px-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100 text-sm">
                            {sortedProducts.length === 0 ? (
                                <tr>
                                    <td colSpan="8" className="py-8 text-center text-slate-500 font-medium">
                                        No organic products found in catalog.
                                    </td>
                                </tr>
                            ) : (
                                sortedProducts.map((p) => {
                                    const defaultVar = p.variants?.[0] || {};
                                    const imgUrl = getImageUrl(p.imageUrl);
                                    const currentOrderVal = productDisplayOrderInputs[p.id] !== undefined ? productDisplayOrderInputs[p.id] : (p.displayOrder != null ? p.displayOrder : 0);

                                    return (
                                        <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                                            <td className="py-3 px-4 text-center whitespace-nowrap">
                                                <div className="flex items-center justify-center gap-1.5">
                                                    <input
                                                        type="number"
                                                        min="0"
                                                        className="w-16 px-2 py-1 bg-slate-50 border border-emerald-300 rounded-lg text-xs font-mono font-bold text-center text-emerald-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                                                        value={currentOrderVal}
                                                        onChange={(e) => setProductDisplayOrderInputs({ ...productDisplayOrderInputs, [p.id]: e.target.value })}
                                                        onKeyDown={(e) => {
                                                            if (e.key === "Enter") {
                                                                handleProductDisplayOrderUpdate(p.id, currentOrderVal);
                                                            }
                                                        }}
                                                        title="Press Enter or click 💾 to save"
                                                    />
                                                    <button
                                                        type="button"
                                                        className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 p-1 rounded-lg border border-emerald-200 font-bold text-xs transition-all"
                                                        onClick={() => handleProductDisplayOrderUpdate(p.id, currentOrderVal)}
                                                        title="Save Order Number"
                                                    >
                                                        💾
                                                    </button>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 text-center">
                                                <div className="flex flex-col items-center gap-1">
                                                    <img
                                                        src={imgUrl}
                                                        alt={p.name}
                                                        className="w-14 h-14 object-cover rounded-xl border border-slate-200 shadow-sm"
                                                        onError={(e) => {
                                                            e.target.onerror = null;
                                                            e.target.src = "/media/placeholder.png";
                                                        }}
                                                    />
                                                    <label className="text-[11px] font-semibold text-emerald-600 hover:text-emerald-700 cursor-pointer hover:underline">
                                                        Change Photo
                                                        <input type="file" accept="image/*" className="hidden" onChange={(e) => handleQuickImageUpload(p.id, e.target.files[0])} />
                                                    </label>
                                                </div>
                                            </td>
                                            <td className="py-3 px-4 font-bold text-slate-900">{p.name}</td>
                                            <td className="py-3 px-4">
                                                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-mono font-bold bg-amber-50 text-amber-800 border border-amber-200">
                                                    {p.hsnCode || "1006"}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-slate-600 font-medium">{p.category?.name || "Unassigned"}</td>
                                            <td className="py-3 px-4">
                                                <span className="inline-flex items-center px-2.5 py-1 rounded-lg text-xs font-semibold bg-slate-100 text-slate-800 border border-slate-200">
                                                    {defaultVar.variantName || "Standard"}: ₹{defaultVar.discountPrice || defaultVar.price || 0}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4">
                                                <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-bold ${
                                                    p.active
                                                        ? "bg-emerald-500/10 text-emerald-700 border border-emerald-500/20"
                                                        : "bg-slate-100 text-slate-600 border border-slate-200"
                                                }`}>
                                                    {p.active ? "Active" : "Inactive"}
                                                </span>
                                            </td>
                                            <td className="py-3 px-4 text-right">
                                                <div className="flex items-center justify-end gap-2">
                                                    <button
                                                        className="bg-slate-100 hover:bg-slate-200 text-slate-800 font-bold text-xs px-3 py-1.5 rounded-lg border border-slate-300 transition-all shadow-sm"
                                                        onClick={() => handleEditProduct(p)}
                                                    >
                                                        Edit
                                                    </button>
                                                    <button
                                                        className="bg-rose-50 hover:bg-rose-100 text-rose-700 font-bold text-xs px-3 py-1.5 rounded-lg border border-rose-200 transition-all shadow-sm"
                                                        onClick={() => handleDeleteProduct(p.id)}
                                                    >
                                                        Delete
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
            </div>

            {/* PRODUCT MODAL */}
            {showProductModal && (
                <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4 overflow-y-auto">
                    <div className="bg-white rounded-3xl shadow-2xl max-w-3xl w-full border border-slate-100 my-8 overflow-hidden">
                        <div className="bg-emerald-700 text-white px-6 py-4 flex items-center justify-between">
                            <h3 className="text-lg font-extrabold flex items-center gap-2">
                                <span>📦</span> {editingProductId ? "Edit Organic Product" : "Add New Organic Product"}
                            </h3>
                            <button
                                type="button"
                                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white font-bold transition-all"
                                onClick={() => setShowProductModal(false)}
                            >
                                &times;
                            </button>
                        </div>

                        <form onSubmit={handleSaveProduct} className="p-6 space-y-5 max-h-[75vh] overflow-y-auto custom-scrollbar">
                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Product Name</label>
                                    <input
                                        type="text"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                                        value={productForm.name}
                                        onChange={(e) => setProductForm({ ...productForm, name: e.target.value })}
                                        required
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Slug (URL Keyword)</label>
                                    <input
                                        type="text"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                                        value={productForm.slug}
                                        onChange={(e) => setProductForm({ ...productForm, slug: e.target.value })}
                                        placeholder="e.g. kattuyanam-rice"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                                        Display Order / Sequence #
                                    </label>
                                    <input
                                        type="number"
                                        min="0"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-bold font-mono focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all text-emerald-800"
                                        placeholder="e.g. 10, 20, 30..."
                                        value={productForm.displayOrder != null ? productForm.displayOrder : 0}
                                        onChange={(e) => setProductForm({ ...productForm, displayOrder: e.target.value })}
                                    />
                                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">Lower numbers appear first on storefront UI cards</p>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">HSN Code</label>
                                    <input
                                        type="text"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all font-mono"
                                        value={productForm.hsnCode}
                                        onChange={(e) => setProductForm({ ...productForm, hsnCode: e.target.value })}
                                        placeholder="1006"
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Category</label>
                                    <select
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                                        value={productForm.categoryId}
                                        onChange={(e) => setProductForm({ ...productForm, categoryId: e.target.value })}
                                    >
                                        <option value="">Select Category</option>
                                        {categories.map((c) => (
                                            <option key={c.id} value={c.id}>{c.name}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Short Description</label>
                                    <input
                                        type="text"
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                                        value={productForm.shortDescription}
                                        onChange={(e) => setProductForm({ ...productForm, shortDescription: e.target.value })}
                                    />
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Full Description</label>
                                    <textarea
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                                        rows="3"
                                        value={productForm.fullDescription}
                                        onChange={(e) => setProductForm({ ...productForm, fullDescription: e.target.value })}
                                    ></textarea>
                                </div>
                                <div className="sm:col-span-2">
                                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">Health Benefits & Culinary Uses</label>
                                    <textarea
                                        className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm font-medium focus:ring-2 focus:ring-emerald-500 focus:bg-white transition-all"
                                        rows="2"
                                        value={productForm.benefits}
                                        onChange={(e) => setProductForm({ ...productForm, benefits: e.target.value })}
                                    ></textarea>
                                </div>
                            </div>

                            {/* Multilingual Metadata Section */}
                            <div className="bg-amber-50/60 p-4 rounded-2xl border border-amber-200 space-y-3">
                                <h4 className="font-bold text-amber-900 text-sm flex items-center gap-1.5">
                                    <span>🌐</span> Multilingual Product Metadata (Optional)
                                </h4>
                                <p className="text-xs text-amber-800 mb-2">
                                    Enter translated product name and short description for Indian regional languages:
                                </p>
                                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                                    {[
                                        { code: "ta", label: "Tamil (தமிழ்)" },
                                        { code: "hi", label: "Hindi (हिंदी)" },
                                        { code: "te", label: "Telugu (తెలుగు)" },
                                        { code: "kn", label: "Kannada (ಕನ್ನಡ)" },
                                        { code: "ml", label: "Malayalam (മലയാളം)" },
                                        { code: "mr", label: "Marathi (मराठी)" },
                                        { code: "bn", label: "Bengali (বাংলা)" },
                                        { code: "pa", label: "Punjabi (ਪੰਜਾਬੀ)" }
                                    ].map((lang) => (
                                        <div key={lang.code} className="p-2.5 bg-white rounded-xl border border-amber-200 space-y-1.5">
                                            <span className="block text-xs font-bold text-amber-900">{lang.label}</span>
                                            <input
                                                type="text"
                                                placeholder="Translated Product Name"
                                                className="w-full px-2.5 py-1.5 bg-amber-50/40 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
                                                value={productForm.nameTranslations?.[lang.code] || ""}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setProductForm((prev) => ({
                                                        ...prev,
                                                        nameTranslations: { ...(prev.nameTranslations || {}), [lang.code]: val }
                                                    }));
                                                }}
                                            />
                                            <input
                                                type="text"
                                                placeholder="Translated Short Description"
                                                className="w-full px-2.5 py-1.5 bg-amber-50/40 border border-slate-200 rounded-lg text-xs font-medium focus:ring-2 focus:ring-amber-500 outline-none"
                                                value={productForm.descriptionTranslations?.[lang.code] || ""}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setProductForm((prev) => ({
                                                        ...prev,
                                                        descriptionTranslations: { ...(prev.descriptionTranslations || {}), [lang.code]: val }
                                                    }));
                                                }}
                                            />
                                        </div>
                                    ))}
                                </div>
                            </div>

                            {/* Multi-Image & Video Gallery */}
                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                                <h4 className="font-bold text-emerald-800 text-sm flex items-center gap-1.5">
                                    <span>🖼️</span> Product Media & Video Gallery
                                </h4>

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Upload Product Photos (Max 1MB per image):</label>
                                    <input
                                        type="file"
                                        accept="image/*"
                                        multiple
                                        className="w-full text-xs text-slate-600 bg-white border border-slate-200 rounded-xl p-2"
                                        onChange={handleMultiImageUpload}
                                        disabled={uploadingImage}
                                    />
                                    {uploadingImage && <p className="text-xs text-emerald-600 font-bold mt-1">Uploading images...</p>}
                                </div>

                                {/* Image Previews with Drag-and-Drop & Sequence Display */}
                                {productForm.imageUrls && productForm.imageUrls.length > 0 && (
                                    <div className="space-y-2 pt-1">
                                        <div className="flex items-center justify-between text-xs text-slate-500 font-semibold px-0.5">
                                            <span className="flex items-center gap-1.5 text-emerald-800 font-bold">
                                                <span>📸</span> {productForm.imageUrls.length} Photo{productForm.imageUrls.length > 1 ? "s" : ""} Attached
                                            </span>
                                            <span className="text-[11px] text-slate-400">
                                                Drag to reorder • Position #1 is Main Photo
                                            </span>
                                        </div>

                                        <div className="p-2.5 bg-emerald-50/70 border border-emerald-200/80 rounded-xl text-[11px] text-emerald-900 flex items-start gap-2">
                                            <span className="text-sm">💡</span>
                                            <p className="m-0 leading-tight">
                                                <b>Swappable Photo Gallery:</b> Click &amp; drag any card to swap order, or click the <b>◀ ▶</b> buttons. The order set here will be preserved and reflected in the customer storefront gallery.
                                            </p>
                                        </div>

                                        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5 pt-1">
                                            {productForm.imageUrls.map((url, idx) => {
                                                const isPrimary = idx === 0 || productForm.imageUrl === url;
                                                const isDragging = draggedImageIndex === idx;
                                                const isDragOver = dragOverImageIndex === idx && !isDragging;

                                                return (
                                                    <div
                                                        key={`${url}-${idx}`}
                                                        draggable
                                                        onDragStart={(e) => handleImageDragStart(e, idx)}
                                                        onDragOver={(e) => handleImageDragOver(e, idx)}
                                                        onDragEnter={(e) => handleImageDragEnter(e, idx)}
                                                        onDragLeave={(e) => handleImageDragLeave(e, idx)}
                                                        onDrop={(e) => handleImageDrop(e, idx)}
                                                        onDragEnd={handleImageDragEnd}
                                                        className={`relative group rounded-xl p-2 border transition-all duration-200 select-none flex flex-col justify-between ${
                                                            isDragging
                                                                ? "opacity-40 border-dashed border-emerald-500 bg-emerald-50/40 scale-95"
                                                                : isDragOver
                                                                ? "ring-2 ring-emerald-500 border-emerald-500 bg-emerald-50 shadow-md scale-105"
                                                                : isPrimary
                                                                ? "border-2 border-emerald-600 bg-emerald-50/20 shadow-xs"
                                                                : "border-slate-200 bg-white hover:border-slate-300 shadow-2xs"
                                                        }`}
                                                        style={{ cursor: "grab" }}
                                                    >
                                                        {/* Top Ribbon: Sequence Badge & Delete Button */}
                                                        <div className="flex items-center justify-between gap-1 mb-1.5">
                                                            <div className="flex items-center gap-1">
                                                                <span
                                                                    className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                                                                        idx === 0
                                                                            ? "bg-emerald-600 text-white shadow-2xs"
                                                                            : "bg-slate-700 text-white"
                                                                    }`}
                                                                    title={idx === 0 ? "Main storefront image" : `Position ${idx + 1}`}
                                                                >
                                                                    #{idx + 1}{idx === 0 ? " Main" : ""}
                                                                </span>
                                                                <span className="text-slate-400 text-xs cursor-grab active:cursor-grabbing" title="Drag to reorder">
                                                                    ⠿
                                                                </span>
                                                            </div>

                                                            <button
                                                                type="button"
                                                                className="w-5 h-5 rounded-full bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white flex items-center justify-center text-xs font-black transition-colors"
                                                                title="Delete this image"
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleRemoveImage(idx);
                                                                }}
                                                            >
                                                                &times;
                                                            </button>
                                                        </div>

                                                        {/* Thumbnail Preview */}
                                                        <div className="relative w-full h-24 rounded-lg overflow-hidden bg-slate-100 border border-slate-100 flex items-center justify-center">
                                                            <img
                                                                src={getImageUrl(url)}
                                                                alt={`${productForm.name || "Media"} ${idx + 1}`}
                                                                className="w-full h-full object-cover pointer-events-none"
                                                                onError={(e) => {
                                                                    e.target.onerror = null;
                                                                    e.target.src = "/media/placeholder.png";
                                                                }}
                                                            />
                                                            {isDragOver && (
                                                                <div className="absolute inset-0 bg-emerald-600/20 backdrop-blur-[1px] flex items-center justify-center text-emerald-900 font-extrabold text-[11px] rounded-lg">
                                                                    Drop Here ↷
                                                                </div>
                                                            )}
                                                        </div>

                                                        {/* Quick Reorder Controls (Arrow buttons + Set Main) */}
                                                        <div className="mt-2 pt-1 border-t border-slate-100 flex items-center justify-between text-[11px]">
                                                            <button
                                                                type="button"
                                                                disabled={idx === 0}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleMoveImageLeft(idx);
                                                                }}
                                                                title="Move Left"
                                                                className="w-6 h-6 rounded flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100 hover:text-emerald-700 disabled:opacity-25 disabled:cursor-not-allowed"
                                                            >
                                                                ◀
                                                            </button>

                                                            {idx !== 0 ? (
                                                                <button
                                                                    type="button"
                                                                    onClick={(e) => {
                                                                        e.stopPropagation();
                                                                        handleSetPrimaryImage(url);
                                                                    }}
                                                                    title="Move to #1 Main position"
                                                                    className="text-[10px] text-emerald-700 font-bold hover:underline px-1 py-0.5"
                                                                >
                                                                    Set Main
                                                                </button>
                                                            ) : (
                                                                <span className="text-[10px] text-emerald-800 font-extrabold">
                                                                    Primary
                                                                </span>
                                                            )}

                                                            <button
                                                                type="button"
                                                                disabled={idx === productForm.imageUrls.length - 1}
                                                                onClick={(e) => {
                                                                    e.stopPropagation();
                                                                    handleMoveImageRight(idx);
                                                                }}
                                                                title="Move Right"
                                                                className="w-6 h-6 rounded flex items-center justify-center font-bold text-slate-600 hover:bg-slate-100 hover:text-emerald-700 disabled:opacity-25 disabled:cursor-not-allowed"
                                                            >
                                                                ▶
                                                            </button>
                                                        </div>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    </div>
                                )}

                                <div>
                                    <label className="block text-xs font-bold text-slate-700 mb-1">Upload Product Video (MP4, Max 10MB):</label>
                                    <input
                                        type="file"
                                        accept="video/*"
                                        className="w-full text-xs text-slate-600 bg-white border border-slate-200 rounded-xl p-2"
                                        onChange={handleVideoUpload}
                                        disabled={uploadingVideo}
                                    />
                                    {uploadingVideo && <p className="text-xs text-emerald-600 font-bold mt-1">Uploading video...</p>}
                                </div>

                                {productForm.videoUrl && (
                                    <div className="flex items-center justify-between p-2.5 bg-white rounded-xl border border-slate-200 text-xs">
                                        <span className="font-bold text-emerald-700 truncate">🎥 {productForm.videoUrl}</span>
                                        <button type="button" className="text-rose-600 font-bold hover:underline ml-2" onClick={handleRemoveVideo}>Remove</button>
                                    </div>
                                )}
                            </div>

                            {/* Variants Section */}
                            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 space-y-3">
                                <div className="flex items-center justify-between">
                                    <h4 className="font-bold text-slate-900 text-sm">Pack Sizes & Pricing Variants</h4>
                                    <button type="button" className="text-xs font-bold text-emerald-700 hover:text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-lg" onClick={handleAddVariant}>+ Add Size</button>
                                </div>
                                {(productForm.variants || []).map((v, idx) => (
                                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                                        <div className="col-span-5">
                                            <input
                                                type="text"
                                                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-medium"
                                                placeholder="Variant Name (e.g. 5kg)"
                                                value={v.variantName}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setProductForm((prev) => {
                                                        const updated = [...(prev.variants || [])];
                                                        updated[idx].variantName = val;
                                                        return { ...prev, variants: updated };
                                                    });
                                                }}
                                            />
                                        </div>
                                        <div className="col-span-3">
                                            <input
                                                type="number"
                                                step="0.01"
                                                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold"
                                                placeholder="Price (₹)"
                                                value={v.price}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setProductForm((prev) => {
                                                        const updated = [...(prev.variants || [])];
                                                        updated[idx].price = val;
                                                        return { ...prev, variants: updated };
                                                    });
                                                }}
                                            />
                                        </div>
                                        <div className="col-span-3">
                                            <input
                                                type="number"
                                                step="0.01"
                                                className="w-full px-3 py-1.5 bg-white border border-slate-200 rounded-lg text-xs font-bold text-emerald-700"
                                                placeholder="Offer (₹)"
                                                value={v.discountPrice}
                                                onChange={(e) => {
                                                    const val = e.target.value;
                                                    setProductForm((prev) => {
                                                        const updated = [...(prev.variants || [])];
                                                        updated[idx].discountPrice = val;
                                                        return { ...prev, variants: updated };
                                                    });
                                                }}
                                            />
                                        </div>
                                        <div className="col-span-1 text-center">
                                            <button type="button" className="text-slate-400 hover:text-rose-600 font-bold" onClick={() => handleRemoveVariant(idx)}>&times;</button>
                                        </div>
                                    </div>
                                ))}
                            </div>

                            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4" checked={productForm.featured} onChange={(e) => setProductForm({ ...productForm, featured: e.target.checked })} />
                                    <span className="text-xs font-bold text-slate-800">Mark as Featured Product</span>
                                </label>
                                <label className="flex items-center gap-2 cursor-pointer">
                                    <input type="checkbox" className="rounded text-emerald-600 focus:ring-emerald-500 w-4 h-4" checked={productForm.active} onChange={(e) => setProductForm({ ...productForm, active: e.target.checked })} />
                                    <span className="text-xs font-bold text-slate-800">Active in Store Catalog</span>
                                </label>
                            </div>

                            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
                                <button type="button" className="px-4 py-2 text-xs font-bold text-slate-600 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-xl" onClick={() => setShowProductModal(false)}>Cancel</button>
                                <button type="submit" className="px-5 py-2 text-xs font-bold text-white bg-emerald-600 hover:bg-emerald-700 rounded-xl shadow-sm">Save Product</button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default AdminProducts;
