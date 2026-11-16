import React, { useEffect, Suspense, lazy } from "react";
import "./App.css";
import { BrowserRouter as Router, Route, Routes, useLocation, Navigate } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";
import { ThemeProvider } from "./context/ThemeContext";
import Header from './Component/Header';
import Footer from "./Component/Footer";
import Home from "./pages/Home";
import FloatingWhatsApp from "./Component/FloatingWhatsApp";
import SEO from "./Component/SEO";

// Lazy-loaded routes for optimal initial page load and code splitting
const Blog = lazy(() => import("./pages/About/Blog"));
const BlogCategory = lazy(() => import("./pages/About/BlogCategory"));
const BlogSingle = lazy(() => import("./pages/About/BlogSingle"));
const Product = lazy(() => import("./pages/Shop/Shop"));
const ProductGridCol3 = lazy(() => import("./pages/Shop/ShopGridCol3"));
const ProductListCol = lazy(() => import("./pages/Shop/ShopListCol"));
const ProductCart = lazy(() => import("./pages/Shop/ShopCart"));
const ProductCheckOut = lazy(() => import("./pages/Shop/ShopCheckOut"));
const ProductWishList = lazy(() => import("./pages/Shop/ShopWishList"));
const ProductDetails = lazy(() => import("./pages/Shop/ProductDetails"));
const TrackOrder = lazy(() => import("./pages/TrackOrder"));

const MyAccountOrder = lazy(() => import("./pages/Accounts/MyAccountOrder"));
const MyAccountSetting = lazy(() => import("./pages/Accounts/MyAcconutSetting"));
const MyAcconutNotification = lazy(() => import("./pages/Accounts/MyAcconutNotification"));
const MyAcconutPaymentMethod = lazy(() => import("./pages/Accounts/MyAcconutPaymentMethod"));
const MyAccountAddress = lazy(() => import("./pages/Accounts/MyAccountAddress"));
const MyAccountComplaint = lazy(() => import("./pages/Accounts/MyAccountComplaint"));
const MyAccountReview = lazy(() => import("./pages/Accounts/MyAccountReviews"));
const MyAccountReviews = lazy(() => import("./pages/Accounts/MyAccountReviews"));

const FAQ = lazy(() => import("./pages/FooterElements/Faq"));
const Coupons = lazy(() => import("./pages/FooterElements/Coupons"));
const Careers = lazy(() => import("./pages/FooterElements/Careers"));
const HelpCenter = lazy(() => import("./pages/FooterElements/HelpCenter"));
const TermsConditions = lazy(() => import("./pages/FooterElements/TermsConditions"));
const PrivacyPolicy = lazy(() => import("./pages/FooterElements/PrivacyPolicy"));
const ReturnPolicy = lazy(() => import("./pages/FooterElements/ReturnPolicy"));
const RefundPolicy = lazy(() => import("./pages/FooterElements/RefundPolicy"));

const AdminLogin = lazy(() => import("./pages/Admin/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/Admin/AdminDashboard"));

const RouteLoadingFallback = () => (
  <div className="flex items-center justify-center min-h-[50vh] py-16">
    <div className="flex flex-col items-center gap-3">
      <div className="w-10 h-10 border-3 border-emerald-600 border-t-transparent rounded-full animate-spin"></div>
      <span className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 tracking-wide">
        Loading...
      </span>
    </div>
  </div>
);

const ScrollToTopOnNavigation = () => {
  const { pathname, search } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname, search]);
  return null;
};

const AppContent = () => {
  const location = useLocation();
  const isAdminRoute = location.pathname.startsWith("/admin");

  return (
    <div>
      <SEO />
      <ScrollToTopOnNavigation />
      {!isAdminRoute && <Header />}
      {!isAdminRoute && <FloatingWhatsApp />}
      <Suspense fallback={<RouteLoadingFallback />}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/TrackOrder" element={<TrackOrder />} />
          <Route path="/track" element={<TrackOrder />} />
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/Grocery-react" element={<Home />} />
          <Route path="/Grocery-react/" element={<Home />} />
          {/* Product Details page */}
          <Route path="/product/:slug" element={<ProductDetails />} />
          <Route path="/product/id/:id" element={<ProductDetails />} />
          <Route path="/ProductDetails" element={<ProductDetails />} />
          {/* Shop pages */}
          <Route path="/Product" element={<Product />} />
          <Route path="/ProductGridCol3" element={<ProductGridCol3 />} />
          <Route path="/ProductListCol" element={<ProductListCol />} />
          <Route path="/ProductWishList" element={<ProductWishList />} />
          <Route path="/ProductCheckOut" element={<ProductCheckOut />} />
          <Route path="/ProductCart" element={<ProductCart />} />
          {/* Accounts pages */}
          <Route path="/MyAccountOrder" element={<MyAccountOrder />} />
          <Route path="/MyAccountSetting" element={<MyAccountSetting />} />
          <Route path="/MyAcconutNotification" element={<MyAcconutNotification />} />
          <Route path="/MyAcconutPaymentMethod" element={<MyAcconutPaymentMethod />} />
          <Route path="/MyAccountAddress" element={<MyAccountAddress />} />
          <Route path="/MyAccountComplaint" element={<MyAccountComplaint />} />
          <Route path="/MyAccountReview" element={<MyAccountReview />} />
          <Route path="/MyAccountReviews" element={<MyAccountReviews />} />
          <Route path="/MyAccountForgetPassword" element={<Navigate to="/" replace />} />
          <Route path="/MyAccountSignIn" element={<Navigate to="/" replace />} />
          <Route path="/MyAccountSignUp" element={<Navigate to="/" replace />} />
          {/* About & Blog pages */}
          <Route path="/Blog" element={<Blog />} />
          <Route path="/blog" element={<Blog />} />
          <Route path="/blog/:slug" element={<BlogSingle />} />
          <Route path="/blog/id/:id" element={<BlogSingle />} />
          <Route path="/Blog/:slug" element={<BlogSingle />} />
          <Route path="/Blog/id/:id" element={<BlogSingle />} />
          <Route path="/BlogSingle" element={<BlogSingle />} />
          <Route path="/BlogCategory" element={<BlogCategory />} />
          <Route path="/Contact" element={<Navigate to="/" replace />} />
          <Route path="/AboutUs" element={<Navigate to="/" replace />} />
          {/* Footer Elements */}
          <Route path="/Faq" element={<FAQ />} />
          <Route path="/Coupons" element={<Coupons />} />
          <Route path="/Careers" element={<Careers />} />
          <Route path="/helpcenter" element={<HelpCenter />} />
          {/* Legal Policy Pages */}
          <Route path="/terms-conditions" element={<TermsConditions />} />
          <Route path="/privacy-policy" element={<PrivacyPolicy />} />
          <Route path="/return-policy" element={<ReturnPolicy />} />
          <Route path="/refund-policy" element={<RefundPolicy />} />
        </Routes>
      </Suspense>
      {!isAdminRoute && <Footer />}
    </div>
  );
};

const GOOGLE_CLIENT_ID = process.env.REACT_APP_GOOGLE_CLIENT_ID || "";

const App = () => {
  return (
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <ThemeProvider>
        <Router>
          <AppContent />
        </Router>
      </ThemeProvider>
    </GoogleOAuthProvider>
  );
};

export default App;
