
import { useState } from "react";
import { Header } from "@/components/layout/Header";
import { MainContent } from "@/components/layout/MainContent";
import { AdminRegisterForm } from "@/components/auth/AdminRegisterForm";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";

const SignUpPage = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  return (
    <div className="min-h-screen bg-rea-snowgun-50">
      <Header toggleSidebar={() => {}} isLoggedIn={isLoggedIn} />
      <MainContent sidebarOpen={false}>
        <div className="max-w-5xl mx-auto">
          <div className="mb-6">
            <Link to="/">
              <Button variant="ghost" className="gap-2 text-rea-snowgun-600">
                <ArrowLeft className="h-4 w-4" />
                Back to Home
              </Button>
            </Link>
          </div>
          <AdminRegisterForm />
        </div>
      </MainContent>
    </div>
  );
};

export default SignUpPage;
