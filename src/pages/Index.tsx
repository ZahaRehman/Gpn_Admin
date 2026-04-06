
import { Button } from "@/components/ui/button";
import { Header } from "@/components/layout/Header";
import { LoginForm } from "@/components/auth/LoginForm";
import { useNavigate } from "react-router-dom";
import { Building, ShieldCheck, Users, Settings } from "lucide-react";

const Index = () => {
  const navigate = useNavigate();
  
  const adminFeatures = [
    {
      icon: Users,
      title: "User Management",
      description: "Comprehensive tools to manage and verify agency users across the Global Property Network."
    },
    {
      icon: Building,
      title: "Agency Oversight",
      description: "Monitor and validate agency registrations and property listings globally."
    },
    {
      icon: ShieldCheck,
      title: "Compliance Tracking",
      description: "Ensure regulatory compliance and maintain network integrity."
    },
    {
      icon: Settings,
      title: "System Controls",
      description: "Advanced configuration and monitoring of the REA Global Property Network platform."
    },
  ];

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <Header toggleSidebar={() => {}} />
      
      {/* Hero Section */}
      <section className="pt-32 pb-16 px-4">
        <div className="container mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
            <div className="space-y-6 animate-fade-in">
              <div className="inline-flex items-center px-3 py-1 rounded-full bg-rea-snowgun-50 text-rea-snowgun-700 text-sm mb-2">
                <span className="bg-rea-red h-2 w-2 rounded-full mr-2"></span>
                REA Global Property Network
              </div>
              
              <h1 className="text-4xl md:text-5xl font-bold text-rea-snowgun-800 leading-tight">
                REA GPN <span className="text-rea-red">Admin Portal</span>
              </h1>
              
              <p className="text-lg text-rea-snowgun-600 leading-relaxed">
                Centralized management platform for monitoring and managing global property network agencies, ensuring quality and compliance.
              </p>
              
              <div className="flex flex-col sm:flex-row gap-4 pt-4">
                <Button 
                  className="bg-rea-red hover:bg-rea-red/90 text-white font-medium px-6 py-6"
                  onClick={() => navigate("/admin")}
                >
                  Access Dashboard
                  <ShieldCheck className="ml-2 h-4 w-4" />
                </Button>
              </div>
            </div>
            
            <div className="relative animate-fade-in">
              <div className="absolute inset-0 bg-gradient-to-r from-rea-red/20 to-blue-500/20 rounded-2xl transform rotate-3 scale-95 blur-xl opacity-30"></div>
              <div className="bg-white p-6 rounded-xl shadow-lg border border-rea-snowgun-100 relative z-10">
                <LoginForm />
              </div>
            </div>
          </div>
        </div>
      </section>
      
      {/* Features Section */}
      <section className="py-20 bg-rea-snowgun-50">
        <div className="container mx-auto px-4">
          <div className="text-center max-w-3xl mx-auto mb-16">
            <h2 className="text-3xl font-bold text-rea-snowgun-800 mb-4">
              Administrative Capabilities
            </h2>
            <p className="text-rea-snowgun-600">
              Powerful tools designed for comprehensive management of the Global Property Network ecosystem.
            </p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {adminFeatures.map((feature, index) => (
              <div 
                key={index} 
                className="bg-white p-6 rounded-xl border border-rea-snowgun-100 hover-float"
              >
                <div className="w-12 h-12 rounded-lg bg-rea-red/10 flex items-center justify-center mb-4">
                  <feature.icon className="h-6 w-6 text-rea-red" />
                </div>
                <h3 className="text-xl font-semibold text-rea-snowgun-800 mb-2">
                  {feature.title}
                </h3>
                <p className="text-rea-snowgun-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      
      {/* Footer */}
      <footer className="py-8 border-t border-rea-snowgun-100">
        <div className="container mx-auto px-4">
          <div className="flex flex-col md:flex-row justify-between items-center">
            <div className="flex items-center mb-4 md:mb-0">
              <div className="w-8 h-8 bg-rea-red rounded flex items-center justify-center mr-2">
                <span className="text-white font-bold text-xs">REA</span>
              </div>
              <span className="font-bold text-lg text-rea-snowgun-700">GPN</span>
              <span className="text-rea-snowgun-500 ml-2">Admin Portal</span>
            </div>
            <div className="text-rea-snowgun-500 text-sm">
              © {new Date().getFullYear()} REA Group Ltd. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Index;

