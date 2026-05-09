import { Route, Routes } from "react-router-dom";
import { Toaster } from "react-hot-toast";
import MainLayout from "./layouts/MainLayout";
import HomePage from "./pages/HomePage";
import AuthPage from "./pages/AuthPage";
import ForgotPasswordPage from "./pages/ForgotPasswordPage";
import ListingsPage from "./pages/ListingsPage";
import CarDetailPage from "./pages/CarDetailPage";
import SellerDashboardPage from "./pages/SellerDashboardPage";
import AdminDashboardPage from "./pages/AdminDashboardPage";
import ChatPage from "./pages/ChatPage";
import BuyerProfilePage from "./pages/BuyerProfilePage";
import VehicleEstimatePage from "./pages/VehicleEstimatePage";
import ProtectedRoute from "./components/ProtectedRoute";

export default function App() {
  return (
    <MainLayout>
      <Toaster position="top-right" />
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/register" element={<AuthPage mode="register" />} />
        <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        <Route path="/listings" element={<ListingsPage />} />
        <Route path="/cars/:id" element={<CarDetailPage />} />
        <Route
          path="/chat"
          element={
            <ProtectedRoute roles={["buyer", "seller"]}>
              <ChatPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/profile"
          element={
            <ProtectedRoute roles={["buyer"]}>
              <BuyerProfilePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/estimate"
          element={
            <ProtectedRoute roles={["buyer"]}>
              <VehicleEstimatePage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/seller"
          element={
            <ProtectedRoute roles={["seller"]}>
              <SellerDashboardPage />
            </ProtectedRoute>
          }
        />
        <Route
          path="/admin"
          element={
            <ProtectedRoute roles={["admin"]}>
              <AdminDashboardPage />
            </ProtectedRoute>
          }
        />
      </Routes>
    </MainLayout>
  );
}
