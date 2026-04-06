import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useNavigate } from "react-router-dom";
import { toast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Separator } from "@/components/ui/separator";

export const AdminRegisterForm = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [registrationCode, setRegistrationCode] = useState("");
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      console.log("Starting admin registration via edge function");
      
      // Call the register-admin edge function which handles everything server-side
      const { data, error } = await supabase.functions.invoke('register-admin', {
        body: { name, email, password, registrationCode }
      });

      console.log("Registration result:", { data, error });

      if (error || !data?.success) {
        console.error("Registration failed:", error || data?.error);
        toast({
          title: "Registration Failed",
          description: data?.error || error?.message || "An unexpected error occurred",
          variant: "destructive"
        });
        setIsLoading(false);
        return;
      }

      toast({
        title: "Account Created!",
        description: data.message || "You can now log in with your credentials",
      });
      
      navigate("/login");
    } catch (error: any) {
      console.error("Unexpected error during registration:", error);
      toast({
        title: "Registration Failed",
        description: "An unexpected error occurred. Please try again.",
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="text-center mb-8">
        <h2 className="text-2xl font-bold text-rea-snowgun-800 mb-2">Register as Admin</h2>
        <p className="text-rea-snowgun-500">Create your REA GPN Admin account</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="space-y-2">
          <Label htmlFor="name">Full Name</Label>
          <Input
            id="name"
            type="text"
            placeholder="Your name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="bg-white border-rea-snowgun-200 focus:border-rea-red"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            type="email"
            placeholder="name@company.com"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="bg-white border-rea-snowgun-200 focus:border-rea-red"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="password">Password</Label>
          <Input
            id="password"
            type="password"
            placeholder="••••••••"
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="bg-white border-rea-snowgun-200 focus:border-rea-red"
          />
          <p className="text-xs text-rea-snowgun-500">
            Only required for new accounts. If you already have an account, leave this blank.
          </p>
        </div>

        <Separator />

        <div className="space-y-2">
          <Label htmlFor="registrationCode">Admin Registration Code</Label>
          <Input
            id="registrationCode"
            type="text"
            placeholder="Enter your registration code"
            required
            value={registrationCode}
            onChange={(e) => setRegistrationCode(e.target.value)}
            className="bg-white border-rea-snowgun-200 focus:border-rea-red"
          />
          <p className="text-xs text-rea-snowgun-500 mt-1">
            Registration codes are provided by super admins and determine your access level.
          </p>
        </div>

        <Button
          type="submit"
          className="w-full bg-rea-red hover:bg-rea-red/90 text-white"
          disabled={isLoading}
        >
          {isLoading ? "Creating account..." : "Register"}
        </Button>

        <div className="text-center text-sm text-rea-snowgun-500">
          Already have an account?{" "}
          <a
            href="/login"
            className="text-rea-red hover:text-rea-red/80 font-medium transition-colors"
          >
            Log in
          </a>
        </div>
      </form>
    </div>
  );
};

export default AdminRegisterForm;
