import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { ThemeProvider } from "@/components/ThemeProvider";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Index from "./pages/Index.tsx";
import NotFound from "./pages/NotFound.tsx";
import Login from "./pages/Login";
import AdminLayout from "./components/AdminLayout";
import Dashboard from "./pages/admin/Dashboard";
import Users from "./pages/admin/Users";
import Trips from "./pages/admin/Trips";
import TripDetail from "./pages/admin/TripDetail";
import TripOverviewTab from "./pages/admin/trip/TripOverviewTab";
import TripMessagesTab from "./pages/admin/trip/TripMessagesTab";
import TripItineraryTab from "./pages/admin/trip/TripItineraryTab";
import TripExpensesTab from "./pages/admin/trip/TripExpensesTab";
import TripTravelTab from "./pages/admin/trip/TripTravelTab";
import TripBookingsTab from "./pages/admin/trip/TripBookingsTab";
import AiResponseDetail from "./pages/admin/AiResponseDetail";
import Bookings from "./pages/admin/Bookings";
import BookingDetail from "./pages/admin/BookingDetail";
import ApiExplorer from "./pages/admin/ApiExplorer";
import ChangePassword from "./pages/admin/ChangePassword";

const queryClient = new QueryClient();

const App = () => (
  <ThemeProvider attribute="class" defaultTheme="light" enableSystem storageKey="yornee-admin-theme">
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <AuthProvider>
            <Routes>
              <Route path="/" element={<Index />} />
              <Route path="/login" element={<Login />} />
              <Route element={<ProtectedRoute />}>
                <Route path="/admin" element={<AdminLayout />}>
                  <Route index element={<Dashboard />} />
                  <Route path="users" element={<Users />} />
                  <Route path="trips" element={<Trips />} />
                  <Route path="trips/:id/ai-responses/:responseId" element={<AiResponseDetail />} />
                  <Route path="trips/:id" element={<TripDetail />}>
                    <Route index element={<TripOverviewTab />} />
                    <Route path="messages" element={<TripMessagesTab />} />
                    <Route path="itinerary" element={<TripItineraryTab />} />
                    <Route path="expenses" element={<TripExpensesTab />} />
                    <Route path="travel" element={<TripTravelTab />} />
                    <Route path="bookings" element={<TripBookingsTab />} />
                  </Route>
                  <Route path="bookings" element={<Bookings />} />
                  <Route path="bookings/:type/:id" element={<BookingDetail />} />
                  <Route path="api-explorer" element={<ApiExplorer />} />
                  <Route path="change-password" element={<ChangePassword />} />
                </Route>
              </Route>
              <Route path="*" element={<NotFound />} />
            </Routes>
          </AuthProvider>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  </ThemeProvider>
);

export default App;
