const getApiBaseUrl = () => {
    if (typeof window !== "undefined") {
        if (window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1") {
            return "http://localhost:8087/api/v1";
        }
        return `${window.location.origin}/api/v1`;
    }
    return "http://localhost:8087/api/v1";
};

export const API_BASE_URL = getApiBaseUrl();

export const getImageUrl = (path) => {
    if (!path) return "/logo_vinnavar.webp";
    if (typeof path === "string" && (path.includes("Grocerylogo") || path.includes("vinnavar_logo") || path.endsWith("/logo.png") || path.includes("logo_vinnavar"))) {
        return "/logo_vinnavar.webp";
    }
    if (path.startsWith("http://") || path.startsWith("https://")) {
        return path;
    }
    if (typeof window !== "undefined" && window.location.hostname !== "localhost" && window.location.hostname !== "127.0.0.1") {
        return path.startsWith("/") ? path : `/${path}`;
    }
    return `http://localhost:8087${path.startsWith("/") ? path : `/${path}`}`;
};

// In-memory cache and in-flight Promise de-duplication to eliminate duplicate network requests
const apiCache = new Map();
const inFlightRequests = new Map();

export const invalidateApiCache = (prefix = "") => {
    if (!prefix) {
        apiCache.clear();
        return;
    }
    for (const key of apiCache.keys()) {
        if (key.startsWith(prefix)) {
            apiCache.delete(key);
        }
    }
};

const fetchWithCacheAndDedup = async (key, fetcher, ttlMs = 20000) => {
    const cached = apiCache.get(key);
    if (cached && Date.now() - cached.timestamp < ttlMs) {
        return cached.data;
    }

    if (inFlightRequests.has(key)) {
        return inFlightRequests.get(key);
    }

    const promise = (async () => {
        try {
            const data = await fetcher();
            apiCache.set(key, { data, timestamp: Date.now() });
            return data;
        } catch (err) {
            console.error(`API request error for ${key}:`, err);
            return null;
        } finally {
            inFlightRequests.delete(key);
        }
    })();

    inFlightRequests.set(key, promise);
    return promise;
};

export const fetchHealth = async () => {
    const res = await fetch(`${API_BASE_URL}/health`);
    return res.json();
};

export const fetchCategories = async () => {
    return fetchWithCacheAndDedup("categories", async () => {
        const res = await fetch(`${API_BASE_URL}/categories`);
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    }, 60000);
};

export const fetchProducts = async (params = {}) => {
    const query = new URLSearchParams(params).toString();
    const cacheKey = query ? `products_${query}` : "products_all";
    return fetchWithCacheAndDedup(cacheKey, async () => {
        const url = query ? `${API_BASE_URL}/products?${query}` : `${API_BASE_URL}/products`;
        const res = await fetch(url);
        if (!res.ok) return [];
        const data = await res.json();
        return Array.isArray(data) ? data : [];
    }, 20000);
};

export const fetchProductBySlug = async (slug) => {
    if (!slug) return null;
    return fetchWithCacheAndDedup(`product_slug_${slug}`, async () => {
        const res = await fetch(`${API_BASE_URL}/products/${slug}`);
        if (!res.ok) return null;
        return res.json();
    }, 30000);
};

export const fetchSettings = async () => {
    return fetchWithCacheAndDedup("settings", async () => {
        const res = await fetch(`${API_BASE_URL}/settings`);
        if (!res.ok) return {};
        const data = await res.json();
        return (data && typeof data === "object") ? data : {};
    }, 60000);
};

// Blog API Services
export const fetchBlogs = async () => {
    const res = await fetch(`${API_BASE_URL}/blogs`);
    if (!res.ok) return [];
    return res.json();
};

export const fetchFeaturedBlog = async () => {
    const res = await fetch(`${API_BASE_URL}/blogs/featured`);
    if (!res.ok) return null;
    return res.json();
};

export const fetchBlogCategories = async () => {
    const res = await fetch(`${API_BASE_URL}/blogs/categories`);
    if (!res.ok) return [];
    return res.json();
};

export const fetchBlogsByCategory = async (category) => {
    const res = await fetch(`${API_BASE_URL}/blogs/category/${encodeURIComponent(category)}`);
    if (!res.ok) return [];
    return res.json();
};

export const fetchBlogBySlug = async (slug) => {
    if (!slug) return null;
    const res = await fetch(`${API_BASE_URL}/blogs/${encodeURIComponent(slug)}`);
    if (!res.ok) return null;
    return res.json();
};

export const fetchBlogById = async (id) => {
    if (!id) return null;
    const res = await fetch(`${API_BASE_URL}/blogs/id/${encodeURIComponent(id)}`);
    if (!res.ok) return null;
    return res.json();
};

// Admin Blog Management API Services
export const fetchAdminBlogs = async () => {
    const res = await fetch(`${API_BASE_URL}/admin/blogs`);
    if (!res.ok) return [];
    return res.json();
};

export const createBlog = async (blogData) => {
    const res = await fetch(`${API_BASE_URL}/admin/blogs`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(blogData)
    });
    return res.json();
};

export const updateBlog = async (id, blogData) => {
    const res = await fetch(`${API_BASE_URL}/admin/blogs/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(blogData)
    });
    return res.json();
};

export const deleteBlog = async (id) => {
    const res = await fetch(`${API_BASE_URL}/admin/blogs/${id}`, {
        method: "DELETE"
    });
    return res.ok;
};

export const uploadImageFile = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE_URL}/admin/settings/upload-asset`, {
        method: "POST",
        body: formData
    });
    if (!res.ok) throw new Error("Failed to upload image");
    const data = await res.json();
    return data.imageUrl;
};

export const uploadBlogVideoFile = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE_URL}/admin/blogs/upload-video`, {
        method: "POST",
        body: formData
    });
    if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        throw new Error(err.error || "Failed to upload video");
    }
    const data = await res.json();
    return data.videoUrl;
};

export const getYouTubeVideoId = (url) => {
    if (!url || typeof url !== "string") return null;
    const clean = url.trim();
    // YouTube Shorts: /shorts/{id}
    const shortsMatch = clean.match(/(?:youtube\.com\/shorts\/)([a-zA-Z0-9_-]+)/);
    if (shortsMatch && shortsMatch[1]) return shortsMatch[1];
    // YouTube watch: ?v={id}
    const watchMatch = clean.match(/(?:youtube\.com\/watch\?v=)([a-zA-Z0-9_-]+)/);
    if (watchMatch && watchMatch[1]) return watchMatch[1];
    // youtu.be/{id}
    const youtuMatch = clean.match(/(?:youtu\.be\/)([a-zA-Z0-9_-]+)/);
    if (youtuMatch && youtuMatch[1]) return youtuMatch[1];
    // youtube.com/embed/{id}
    const embedMatch = clean.match(/(?:youtube\.com\/embed\/)([a-zA-Z0-9_-]+)/);
    if (embedMatch && embedMatch[1]) return embedMatch[1];
    return null;
};

// Wishlist & Cart Identifier Helpers
export const getWishlistId = () => {
    try {
        const customerData = localStorage.getItem("vinnavar_customer");
        if (customerData) {
            const customer = JSON.parse(customerData);
            if (customer && (customer.id || customer.mobileNumber)) {
                const userWishlistId = `user_wishlist_${customer.id || customer.mobileNumber}`;
                localStorage.setItem("vinnavar_wishlist_id", userWishlistId);
                return userWishlistId;
            }
        }
    } catch (e) {}
    let wishlistId = localStorage.getItem("vinnavar_wishlist_id");
    if (!wishlistId) {
        wishlistId = "wishlist_" + Math.random().toString(36).substring(2, 11);
        localStorage.setItem("vinnavar_wishlist_id", wishlistId);
    }
    return wishlistId;
};

export const getCartId = () => {
    try {
        const customerData = localStorage.getItem("vinnavar_customer");
        if (customerData) {
            const customer = JSON.parse(customerData);
            if (customer && (customer.id || customer.mobileNumber)) {
                const userCartId = `user_cart_${customer.id || customer.mobileNumber}`;
                localStorage.setItem("vinnavar_cart_id", userCartId);
                return userCartId;
            }
        }
    } catch (e) {}
    let cartId = localStorage.getItem("vinnavar_cart_id");
    if (!cartId) {
        cartId = "cart_" + Math.random().toString(36).substring(2, 11);
        localStorage.setItem("vinnavar_cart_id", cartId);
    }
    return cartId;
};

export const fetchWishlist = async (wishlistId = getWishlistId()) => {
    const res = await fetch(`${API_BASE_URL}/wishlist/${wishlistId}`);
    if (!res.ok) return { wishlistId, items: [], totalItemCount: 0 };
    return res.json();
};

export const addToWishlist = async (productId, variantId = null) => {
    const wishlistId = getWishlistId();
    const res = await fetch(`${API_BASE_URL}/wishlist/items`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishlistId, productId, variantId })
    });
    if (!res.ok) throw new Error("Failed to add item to wishlist");
    return res.json();
};

export const toggleWishlist = async (productId, variantId = null) => {
    const wishlistId = getWishlistId();
    const res = await fetch(`${API_BASE_URL}/wishlist/toggle`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ wishlistId, productId, variantId })
    });
    if (!res.ok) throw new Error("Failed to toggle wishlist item");
    return res.json();
};

export const removeFromWishlist = async (itemId) => {
    const res = await fetch(`${API_BASE_URL}/wishlist/items/${itemId}`, {
        method: "DELETE"
    });
    return res.ok;
};

export const clearWishlist = async (wishlistId = getWishlistId()) => {
    const res = await fetch(`${API_BASE_URL}/wishlist/${wishlistId}`, {
        method: "DELETE"
    });
    return res.ok;
};

export const mergeWishlist = async (guestWishlistId, userWishlistId) => {
    if (!guestWishlistId || !userWishlistId || guestWishlistId === userWishlistId) return null;
    const res = await fetch(`${API_BASE_URL}/wishlist/merge?guestWishlistId=${encodeURIComponent(guestWishlistId)}&userWishlistId=${encodeURIComponent(userWishlistId)}`, {
        method: "POST"
    });
    if (!res.ok) return null;
    return res.json();
};

export const mergeCart = async (guestCartId, userCartId) => {
    if (!guestCartId || !userCartId || guestCartId === userCartId) return null;
    const res = await fetch(`${API_BASE_URL}/cart/merge?guestCartId=${encodeURIComponent(guestCartId)}&userCartId=${encodeURIComponent(userCartId)}`, {
        method: "POST"
    });
    if (!res.ok) return null;
    return res.json();
};


// Checkout & Razorpay API Services
export const processCodCheckout = async (checkoutData) => {
    const res = await fetch(`${API_BASE_URL}/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(checkoutData)
    });
    if (!res.ok) throw new Error("Failed to process COD checkout");
    return res.json();
};

export const createRazorpayOrder = async (checkoutData) => {
    const res = await fetch(`${API_BASE_URL}/checkout/create-razorpay-order`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(checkoutData)
    });
    if (!res.ok) throw new Error("Failed to create Razorpay order");
    return res.json();
};

export const verifyRazorpayPayment = async (verificationData) => {
    const res = await fetch(`${API_BASE_URL}/checkout/verify-razorpay-payment`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(verificationData)
    });
    if (!res.ok) throw new Error("Failed to verify Razorpay payment");
    return res.json();
};

// Customer Authentication API Services
export const customerRegister = async (registerData) => {
    const res = await fetch(`${API_BASE_URL}/auth/customer/register`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(registerData)
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.message || "Failed to register. Please try again.");
    }
    return data;
};

export const customerLogin = async (loginData) => {
    const res = await fetch(`${API_BASE_URL}/auth/customer/login`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(loginData)
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.message || "Failed to sign in. Please check your credentials.");
    }
    return data;
};

export const customerGoogleLogin = async (idToken) => {
    const res = await fetch(`${API_BASE_URL}/auth/customer/google`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken })
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.message || "Google Sign-In failed. Please try again.");
    }
    return data;
};

export const customerForgotPassword = async (resetData) => {
    const res = await fetch(`${API_BASE_URL}/auth/customer/forgot-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resetData)
    });
    const data = await res.json();
    if (!res.ok) {
        throw new Error(data.message || "Failed to reset password. Please check your details.");
    }
    return data;
};

// Admin Customer Management API Services
export const fetchAdminCustomers = async () => {
    const res = await fetch(`${API_BASE_URL}/admin/customers`);
    if (!res.ok) return [];
    return res.json();
};

export const createAdminCustomer = async (customerData) => {
    const res = await fetch(`${API_BASE_URL}/admin/customers`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customerData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to create customer.");
    return data;
};

export const updateAdminCustomer = async (id, customerData) => {
    const res = await fetch(`${API_BASE_URL}/admin/customers/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(customerData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to update customer.");
    return data;
};

export const deleteAdminCustomer = async (id) => {
    const res = await fetch(`${API_BASE_URL}/admin/customers/${id}`, {
        method: "DELETE"
    });
    if (!res.ok) throw new Error("Failed to delete customer.");
    return true;
};

// Testimonials API Services
export const fetchTestimonials = async () => {
    const res = await fetch(`${API_BASE_URL}/testimonials`);
    if (!res.ok) return [];
    return res.json();
};

export const fetchAdminTestimonials = async () => {
    const res = await fetch(`${API_BASE_URL}/admin/testimonials`);
    if (!res.ok) return [];
    return res.json();
};

export const createAdminTestimonial = async (testimonialData) => {
    const res = await fetch(`${API_BASE_URL}/admin/testimonials`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testimonialData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to create testimonial.");
    return data;
};

export const updateAdminTestimonial = async (id, testimonialData) => {
    const res = await fetch(`${API_BASE_URL}/admin/testimonials/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(testimonialData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to update testimonial.");
    return data;
};

export const deleteAdminTestimonial = async (id) => {
    const res = await fetch(`${API_BASE_URL}/admin/testimonials/${id}`, {
        method: "DELETE"
    });
    if (!res.ok) throw new Error("Failed to delete testimonial.");
    return true;
};

// Reviews & Ratings API Services
export const fetchProductReviews = async (productId) => {
    const res = await fetch(`${API_BASE_URL}/reviews/product/${productId}`);
    if (!res.ok) return { totalReviews: 0, averageRating: 5.0, ratingBreakdown: {}, reviews: [] };
    return res.json();
};

export const fetchUserReviews = async (phone) => {
    const res = await fetch(`${API_BASE_URL}/reviews/user?phone=${encodeURIComponent(phone)}`);
    if (!res.ok) return [];
    return res.json();
};

export const submitProductReview = async (reviewData) => {
    const res = await fetch(`${API_BASE_URL}/reviews`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to submit review.");
    return data;
};

export const updateProductReview = async (id, reviewData) => {
    const res = await fetch(`${API_BASE_URL}/reviews/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(reviewData)
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to update review.");
    return data;
};

export const uploadReviewImage = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE_URL}/reviews/upload-image`, {
        method: "POST",
        body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to upload image.");
    return data;
};

export const uploadReviewImages = async (files) => {
    const formData = new FormData();
    for (let i = 0; i < files.length; i++) {
        formData.append("files", files[i]);
    }
    const res = await fetch(`${API_BASE_URL}/reviews/upload-images`, {
        method: "POST",
        body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to upload images.");
    return data;
};

export const fetchAdminReviews = async () => {
    const res = await fetch(`${API_BASE_URL}/admin/reviews`);
    if (!res.ok) return [];
    return res.json();
};

export const updateAdminReviewStatus = async (id, status) => {
    const res = await fetch(`${API_BASE_URL}/admin/reviews/${id}/status?status=${encodeURIComponent(status)}`, {
        method: "PUT"
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.message || "Failed to update review status.");
    return data;
};

export const deleteAdminReview = async (id) => {
    const res = await fetch(`${API_BASE_URL}/admin/reviews/${id}`, {
        method: "DELETE"
    });
    if (!res.ok) throw new Error("Failed to delete review.");
    return true;
};

export const uploadComplaintImage = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE_URL}/customer/complaints/upload-image`, {
        method: "POST",
        body: formData
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || "Failed to upload complaint image.");
    return data;
};

// --- Social Media Admin API ---
export const fetchSocialMediaLinks = async () => {
    const res = await fetch(`${API_BASE_URL}/social-media`);
    if (!res.ok) return [];
    return res.json();
};

export const createSocialMediaLink = async (payload) => {
    const res = await fetch(`${API_BASE_URL}/social-media/admin`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Failed to create social media link");
    return res.json();
};

export const updateSocialMediaLink = async (id, payload) => {
    const res = await fetch(`${API_BASE_URL}/social-media/admin/${id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload)
    });
    if (!res.ok) throw new Error("Failed to update social media link");
    return res.json();
};

export const deleteSocialMediaLink = async (id) => {
    const res = await fetch(`${API_BASE_URL}/social-media/admin/${id}`, {
        method: "DELETE"
    });
    if (!res.ok) throw new Error("Failed to delete social media link");
    return true;
};
