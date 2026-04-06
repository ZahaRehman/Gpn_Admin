
import { Bell, HelpCircle, Menu, Search, User, LogOut, AlertTriangle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { useState, useEffect } from "react";
import { cn } from "@/lib/utils";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";

interface HeaderProps {
  toggleSidebar: () => void;
  isLoggedIn?: boolean;
  showSearch?: boolean;
}

export const Header = ({ toggleSidebar, isLoggedIn = false, showSearch = true }: HeaderProps) => {
  const [scrolled, setScrolled] = useState(false);
  const [showLogoutDialog, setShowLogoutDialog] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 10);
    };

    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const handleLogout = () => {
    setShowLogoutDialog(true);
  };

  const confirmLogout = async () => {
    await supabase.auth.signOut();
    // Force a redirect to the home page
    navigate("/");
    window.location.href = "/";
  };

  return (
    <header
      className={cn(
        "fixed top-0 left-0 right-0 z-50 transition-all duration-300 py-3",
        scrolled
          ? "bg-white/80 backdrop-blur-md shadow-sm dark:bg-rea-snowgun-800/80"
          : "bg-transparent"
      )}
    >
      <div className="container mx-auto px-4 flex items-center justify-between h-12">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          {isLoggedIn && (
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleSidebar}
              className="lg:hidden flex-shrink-0"
            >
              <Menu className="h-5 w-5" />
            </Button>
          )}

          <a href="/" className="flex items-center gap-3 flex-shrink-0">
            <div className="w-8 h-8 bg-rea-red rounded flex items-center justify-center">
              <span className="text-white font-bold text-xs">REA</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="font-bold text-lg text-rea-snowgun-700">GPN</span>
              <span className="text-rea-snowgun-500 text-sm">Admin Portal</span>
            </div>
          </a>
        </div>

        {isLoggedIn ? (
          <div className="flex items-center gap-2 md:gap-4 flex-shrink-0">
            {showSearch && (
              <div className="relative max-w-md w-full hidden md:block">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-rea-snowgun-400 h-4 w-4" />
                <Input
                  placeholder="Search properties, agencies..."
                  className="pl-9 border-rea-snowgun-200 focus:border-rea-red bg-rea-snowgun-50 focus:ring-rea-red/20"
                />
              </div>
            )}

            {showSearch && (
              <Button variant="ghost" size="icon" className="text-rea-snowgun-600 hover:text-rea-red md:hidden flex-shrink-0">
                <Search className="h-5 w-5" />
              </Button>
            )}

            <Button
              variant="ghost"
              size="icon"
              className="text-rea-snowgun-600 hover:text-rea-red flex-shrink-0"
              onClick={() => navigate("/help")}
            >
              <HelpCircle className="h-5 w-5" />
            </Button>

            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button variant="ghost" size="icon" className="rounded-full flex-shrink-0">
                  <div className="w-8 h-8 rounded-full bg-rea-snowgun-200 flex items-center justify-center text-rea-snowgun-600">
                    <User className="h-4 w-4" />
                  </div>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-56 mt-1 glass-effect border-none">
                <DropdownMenuLabel>My Account</DropdownMenuLabel>
                <DropdownMenuSeparator />
                <DropdownMenuItem onClick={() => navigate("/profile")}>
                  <User className="mr-2 h-4 w-4" />
                  <span>Profile</span>
                </DropdownMenuItem>

                <DropdownMenuItem onClick={handleLogout} className="text-rea-red">
                  <LogOut className="mr-2 h-4 w-4" />
                  Log out
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        ) : (
          <div className="flex items-center gap-2">
            <Button
              variant="ghost"
              className="hover:text-rea-red"
              onClick={() => navigate("/login")}
            >
              Log In
            </Button>
            <Button
              className="bg-rea-red hover:bg-rea-red/90"
              onClick={() => navigate("/signup")}
            >
              Sign Up
            </Button>
          </div>
        )}
      </div>

      {/* Logout Confirmation Dialog */}
      <AlertDialog open={showLogoutDialog} onOpenChange={setShowLogoutDialog}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Log Out</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to log out? You will be redirected to the login page.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={confirmLogout} className="bg-rea-red hover:bg-rea-red/90">
              Confirm
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </header>
  );
};

export default Header;
