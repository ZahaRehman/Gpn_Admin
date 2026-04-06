
import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import NotFound from "./pages/NotFound";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminListings from "./pages/AdminListings";
import EditListingPage from "./pages/EditListingPage";
import ListingEditPage from "./pages/ListingEditPage";
import AdminInvites from "./pages/AdminInvites";
import AdminManagement from "./pages/AdminManagement";
import AdminManagementPage from "./pages/AdminManagementPage";
import UserDetailsPage from "./pages/UserDetailsPage";
import UserProfilePage from "./pages/UserProfilePage";
import Index from "./pages/Index";
import LoginPage from "./pages/Login";
import SignUpPage from "./pages/SignUp";
import HelpPage from "./pages/HelpPage";  
import UsersPage from "./pages/UsersPage";
import ResetPasswordPage from "./pages/ResetPasswordPage";

// Extend the queryClient with better error handling
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 30000,
    },
    mutations: {
      // Updated to use the correct mutation options format
      onSettled: (data, error) => {
        if (error) {
          console.error('Mutation error:', error);
        }
      },
    },
  },
});

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          {/* Home page */}
          <Route path="/" element={<Index />} />
          
          {/* Auth routes */}
          <Route path="/login" element={<LoginPage />} />
          <Route path="/signup" element={<SignUpPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />
          
          {/* Admin routes */}
          <Route path="/admin" element={<AdminDashboard />} />
          <Route path="/admin/users" element={<AdminUsers />} />
          <Route path="/admin/users/:id" element={<UserDetailsPage />} />
          <Route path="/admin/listings" element={<AdminListings />} />
          <Route path="/admin/edit-listings" element={<EditListingPage />} />
          <Route path="/admin/listings/:id/edit" element={<ListingEditPage />} />
          <Route path="/admin/invites" element={<AdminInvites />} />
          <Route path="/admin/management" element={<AdminManagement />} />
          <Route path="/admin/management/admins" element={<AdminManagementPage />} />
          
          {/* User routes */}
          <Route path="/profile" element={<UserProfilePage />} />
          <Route path="/help" element={<HelpPage />} />
          <Route path="/users" element={<UsersPage />} />
          
          {/* Catch-all route */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
