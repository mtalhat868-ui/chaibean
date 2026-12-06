import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import Booking from "./pages/Booking";
import About from "./pages/About";
import Track from "./pages/Track";
import Report from "./pages/Report";
import NotFound from "./pages/NotFound";

// Code splitting: Lazy-load administrative suites

const AdminShell = lazy(() => import("./admin/AdminShell"));
const LoginPage = lazy(() => import("./admin/LoginPage"));
const DashboardPage = lazy(() => import("./admin/DashboardPage"));
const SalesPage = lazy(() => import("./admin/SalesPage"));
const ProductsPage = lazy(() => import("./admin/ProductsPage"));
const CustomersPage = lazy(() => import("./admin/CustomersPage"));
const OrdersPage = lazy(() => import("./admin/OrdersPage"));
const BookingsPage = lazy(() => import("./admin/BookingsPage"));
const TakeawayPage = lazy(() => import("./admin/TakeawayPage"));
const ReportsPage = lazy(() => import("./admin/ReportsPage"));
const ReturnsPage = lazy(() => import("./admin/ReturnsPage"));
const DiscountsPage = lazy(() => import("./admin/DiscountsPage"));
const LogsPage = lazy(() => import("./admin/LogsPage"));
const SecuritySettingsPage = lazy(() => import("./admin/SecuritySettingsPage"));

function PageLoader() {
  return (
    <div className="flex min-h-[60vh] w-full items-center justify-center p-8">
      <div className="flex flex-col items-center gap-3">
        <div className="h-9 w-9 animate-spin rounded-full border-3 border-amber-800/20 border-t-amber-800 dark:border-[#C8956A]/20 dark:border-t-[#C8956A]" />
        <span className="text-xs font-semibold tracking-wider text-stone-500 uppercase dark:text-stone-400">
          Brewing Interface...
        </span>
      </div>
    </div>
  );
}

const router = createBrowserRouter([
  {
    path: "/",
    element: <Layout />,
    children: [
      { index: true, element: <Home /> },
      { path: "menu", element: <Menu /> },
      { path: "booking", element: <Booking /> },
      { path: "about", element: <About /> },
      { path: "track", element: <Track /> },
      { path: "report", element: <Report /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  {
    path: "/admin/login",
    element: (
      <Suspense fallback={<PageLoader />}>
        <LoginPage />
      </Suspense>
    ),
  },
  {
    path: "/admin",
    element: (
      <Suspense fallback={<PageLoader />}>
        <AdminShell />
      </Suspense>
    ),
    children: [
      { index: true, element: <DashboardPage /> },
      { path: "sales", element: <SalesPage /> },
      { path: "products", element: <ProductsPage /> },
      { path: "customers", element: <CustomersPage /> },
      { path: "orders", element: <OrdersPage /> },
      { path: "takeaway", element: <TakeawayPage /> },
      { path: "bookings", element: <BookingsPage /> },
      { path: "reports", element: <ReportsPage /> },
      { path: "returns", element: <ReturnsPage /> },
      { path: "discounts", element: <DiscountsPage /> },
      { path: "logs", element: <LogsPage /> },
      { path: "security", element: <SecuritySettingsPage /> },
      // Backward-compatible alias
      { path: "menu", element: <Navigate to="/admin/products" replace /> },
    ],
  },
  {
    path: "*",
    element: (
      <Suspense fallback={<PageLoader />}>
        <NotFound />
      </Suspense>
    ),
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
