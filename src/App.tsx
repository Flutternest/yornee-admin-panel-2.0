import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Login from "./pages/Login";
import AdminLayout from "./components/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import HomeCarousel from "./pages/admin/HomeCarousel";
import AboutCarousel from "./pages/admin/AboutCarousel";
import ProductsManager from "./pages/admin/ProductsManager";
import CategoriesManager from "./pages/admin/CategoriesManager";
import RegistrationsManager from "./pages/admin/RegistrationsManager";
import EventsManager from "./pages/admin/EventsManager";
import PromoCodesManager from "./pages/admin/PromoCodesManager";
import ParticipantsManager from "./pages/admin/ParticipantsManager";
import SponsorsManager from "./pages/admin/SponsorsManager";
import ChangePassword from "./pages/admin/ChangePassword";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <AuthProvider>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/login" element={<Login />} />
            {/* All /admin routes are protected */}
            <Route element={<ProtectedRoute />}>
              <Route path="/admin" element={<AdminLayout />}>
                <Route index element={<Dashboard />} />
                <Route path="home-carousel" element={<HomeCarousel />} />
                <Route path="about-carousel" element={<AboutCarousel />} />
                <Route path="products" element={<ProductsManager />} />
                <Route path="categories" element={<CategoriesManager />} />
                <Route path="registrations" element={<RegistrationsManager />} />
                <Route path="participants" element={<ParticipantsManager />} />
                <Route path="events" element={<EventsManager />} />
                <Route path="promo-codes" element={<PromoCodesManager />} />
                <Route path="sponsors" element={<SponsorsManager />} />
                <Route path="change-password" element={<ChangePassword />} />
              </Route>
            </Route>
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
