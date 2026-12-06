import { createBrowserRouter, RouterProvider, Navigate } from "react-router-dom";

import Layout from "./components/Layout";
import Home from "./pages/Home";
import Menu from "./pages/Menu";
import Booking from "./pages/Booking";
import About from "./pages/About";
import Track from "./pages/Track";
import Report from "./pages/Report";
import NotFound from "./pages/NotFound";

import AdminShell from "./admin/AdminShell";
import LoginPage from "./admin/LoginPage";
import DashboardPage from "./admin/DashboardPage";
import SalesPage from "./admin/SalesPage";
import ProductsPage from "./admin/ProductsPage";
import CustomersPage from "./admin/CustomersPage";
import OrdersPage from "./admin/OrdersPage";
import BookingsPage from "./admin/BookingsPage";
import TakeawayPage from "./admin/TakeawayPage";
import ReportsPage from "./admin/ReportsPage";
import ReturnsPage from "./admin/ReturnsPage";
import DiscountsPage from "./admin/DiscountsPage";
import LogsPage from "./admin/LogsPage";
import SecuritySettingsPage from "./admin/SecuritySettingsPage";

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
    element: <LoginPage />,
  },
  {
    path: "/admin",
    element: <AdminShell />,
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
    element: <NotFound />,
  },
]);

export default function App() {
  return <RouterProvider router={router} />;
}
