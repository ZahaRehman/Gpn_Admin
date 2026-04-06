
import { useState, useEffect } from "react";
import { 
  Card, 
  CardContent, 
  CardDescription, 
  CardFooter, 
  CardHeader, 
  CardTitle 
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { toast } from "sonner";
import { Check, ChevronRight, MailCheck } from "lucide-react";
import { useNavigate, useLocation } from "react-router-dom";
import { CountryAutocomplete } from "@/components/ui/country-autocomplete";
import { allowedCountries } from "@/utils/countryData";
import { getPricingTier } from "@/utils/pricingData";
import { supabase } from "@/integrations/supabase/client";
import { Separator } from "@/components/ui/separator";
import { Provider } from "@supabase/supabase-js";

const steps = [
  { id: 1, title: "Account Creation" },
  { id: 2, title: "Agency Profile" },
  { id: 3, title: "Document Upload" },
  { id: 4, title: "Payment Details" },
  { id: 5, title: "Terms Agreement" }
];

export const SignUpForm = () => {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [emailSent, setEmailSent] = useState(false);
  const [selectedCountries, setSelectedCountries] = useState<string[]>([]);
  const [idUploaded, setIdUploaded] = useState(false);
  const [licenseUploaded, setLicenseUploaded] = useState(false);
  const [propertyVolume, setPropertyVolume] = useState("");
  const [setupFee, setSetupFee] = useState<number | string>(0);
  const [isLoading, setIsLoading] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  // Detect if user is returning to complete the onboarding flow
  useEffect(() => {
    const savedStep = localStorage.getItem("onboardingStep");
    const savedEmail = localStorage.getItem("userEmail");
    
    if (savedStep && savedEmail) {
      setStep(parseInt(savedStep));
      setEmail(savedEmail);
      toast.info("Welcome back! Please continue your profile setup.");
    }
  }, []);

  // Save the current onboarding progress
  useEffect(() => {
    if (step > 1 && email) {
      localStorage.setItem("onboardingStep", step.toString());
      localStorage.setItem("userEmail", email);
    }
    
    // Clear localStorage when onboarding is complete
    if (step > 5) {
      localStorage.removeItem("onboardingStep");
      localStorage.removeItem("userEmail");
    }
  }, [step, email]);

  // Calculate setup fee based on selected property volume
  useEffect(() => {
    if (propertyVolume) {
      let selectedTier;
      
      switch(propertyVolume) {
        case "1-50":
          selectedTier = { setupFee: 320 };
          break;
        case "51-200":
          selectedTier = { setupFee: 380 };
          break;
        case "201-1000":
          selectedTier = { setupFee: 480 };
          break;
        case "1001-5000":
          selectedTier = { setupFee: 950 };
          break;
        case "5001-15000":
          selectedTier = { setupFee: 1900 };
          break;
        case "15000+":
          selectedTier = { setupFee: "Negotiated" };
          break;
        default:
          selectedTier = null;
      }
      
      setSetupFee(selectedTier ? selectedTier.setupFee : 0);
    }
  }, [propertyVolume]);

  // Helper function to safely check if setupFee is greater than 0
  const hasSetupFee = () => {
    if (typeof setupFee === 'number') {
      return setupFee > 0;
    }
    return false;
  };

  const handleCreateAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    
    try {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });
      
      if (error) {
        toast.error(error.message);
        setIsLoading(false);
        return;
      }
      
      setEmailSent(true);
      toast.success("Verification email sent! Please check your inbox.");
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOAuthSignUp = async (provider: Provider) => {
    try {
      setIsLoading(true);
      const { data, error } = await supabase.auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: `${window.location.origin}/signup?step=2`,
        },
      });
      
      if (error) {
        toast.error(error.message);
      }
    } catch (error) {
      toast.error("An unexpected error occurred");
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyEmail = () => {
    setStep(2);
    setEmailSent(false);
    toast.success("Email verified successfully!");
  };

  const nextStep = () => {
    // For document upload step, check if both documents are uploaded
    if (step === 3 && (!idUploaded || !licenseUploaded)) {
      toast.error("Please upload both required documents before proceeding.");
      return;
    }

    if (step < 5) {
      setStep(step + 1);
      window.scrollTo(0, 0);
    } else {
      toast.success("Application submitted successfully!");
      // Clear onboarding state when complete
      localStorage.removeItem("onboardingStep");
      localStorage.removeItem("userEmail");
      navigate("/dashboard");
    }
  };

  const prevStep = () => {
    if (step > 1) {
      setStep(step - 1);
      window.scrollTo(0, 0);
    }
  };

  const handleIdUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setIdUploaded(true);
      toast.success("ID document uploaded successfully.");
    }
  };

  const handleLicenseUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      setLicenseUploaded(true);
      toast.success("License document uploaded successfully.");
    }
  };

  return (
    <div className="space-y-8">
      {/* Progress Steps */}
      <div className="flex justify-between mb-8 px-4 md:px-0">
        <div className="w-full flex items-center">
          {steps.map((s, idx) => (
            <div key={s.id} className="flex flex-col items-center flex-1">
              <div 
                className={`flex items-center justify-center w-10 h-10 rounded-full border-2
                  ${step >= s.id 
                    ? "border-rea-red bg-rea-red text-white" 
                    : "border-rea-snowgun-300 text-rea-snowgun-500"}`}
              >
                {step > s.id ? <Check className="h-5 w-5" /> : s.id}
              </div>
              <span className={`text-xs mt-2 font-medium hidden md:block ${step >= s.id ? "text-rea-red" : "text-rea-snowgun-500"}`}>
                {s.title}
              </span>
              {idx < steps.length - 1 && (
                <div className={`hidden md:block h-[2px] w-full absolute -z-10 left-0 right-0 mt-5 mx-auto 
                  ${step > idx + 1 ? 'bg-rea-red' : 'bg-rea-snowgun-200'}`} 
                  style={{transform: 'translateX(50%)'}}
                />
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Step 1: Account Creation */}
      {step === 1 && !emailSent && (
        <Card className="border-rea-snowgun-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-rea-snowgun-800">Create your account</CardTitle>
            <CardDescription>
              Enter your details to create an account and start the application process.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4 mb-4">
              <Button 
                type="button" 
                variant="outline"
                className="w-full flex items-center justify-center gap-2 py-5"
                onClick={() => handleOAuthSignUp("google")}
                disabled={isLoading}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" width="24" height="24">
                  <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                  <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                  <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" />
                  <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" />
                </svg>
                Continue with Google
              </Button>
              
              <Button 
                type="button" 
                variant="outline"
                className="w-full flex items-center justify-center gap-2 py-5"
                onClick={() => handleOAuthSignUp("azure")}
                disabled={isLoading}
              >
                <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 23 23" width="23" height="23">
                  <path fill="#f3f3f3" d="M0 0h23v23H0z"/>
                  <path fill="#f35325" d="M1 1h10v10H1z"/>
                  <path fill="#81bc06" d="M12 1h10v10H12z"/>
                  <path fill="#05a6f0" d="M1 12h10v10H1z"/>
                  <path fill="#ffba08" d="M12 12h10v10H12z"/>
                </svg>
                Continue with Microsoft
              </Button>
            </div>

            <div className="relative mb-4">
              <div className="absolute inset-0 flex items-center">
                <Separator className="w-full" />
              </div>
              <div className="relative flex justify-center">
                <span className="bg-white px-2 text-xs text-rea-snowgun-500">OR CONTINUE WITH EMAIL</span>
              </div>
            </div>

            <form onSubmit={handleCreateAccount} className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <Input
                  id="email"
                  type="email"
                  placeholder="your@email.com"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="bg-white border-rea-snowgun-200"
                />
                <p className="text-xs text-rea-snowgun-500">We'll send a verification link to this email</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="password">Password</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="••••••••"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="bg-white border-rea-snowgun-200"
                />
                <p className="text-xs text-rea-snowgun-500">
                  Must be at least 8 characters with 1 uppercase letter, 1 number, and 1 special character
                </p>
              </div>
              
              <div className="flex items-center gap-3 border rounded p-3 border-rea-snowgun-200 bg-rea-snowgun-50">
                <div className="flex-shrink-0">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                    <path d="M11 17H13V11H11V17ZM12 9C12.2833 9 12.5208 8.904 12.7125 8.712C12.9042 8.52 13 8.28267 13 8C13 7.71667 12.9042 7.479 12.7125 7.287C12.5208 7.095 12.2833 6.99933 12 7C11.7167 7 11.4792 7.095 11.2875 7.287C11.0958 7.479 11 7.71667 11 8C11 8.28267 11.0958 8.52 11.2875 8.712C11.4792 8.904 11.7167 9 12 9ZM12 22C10.6167 22 9.31667 21.7375 8.1 21.2125C6.88333 20.6875 5.825 19.975 4.925 19.075C4.025 18.175 3.3125 17.1167 2.7875 15.9C2.2625 14.6833 2 13.3833 2 12C2 10.6167 2.2625 9.31667 2.7875 8.1C3.3125 6.88333 4.025 5.825 4.925 4.925C5.825 4.025 6.88333 3.3125 8.1 2.7875C9.31667 2.2625 10.6167 2 12 2C13.3833 2 14.6833 2.2625 15.9 2.7875C17.1167 3.3125 18.175 4.025 19.075 4.925C19.975 5.825 20.6875 6.88333 21.2125 8.1C21.7375 9.31667 22 10.6167 22 12C22 13.3833 21.7375 14.6833 21.2125 15.9C20.6875 17.1167 19.975 18.175 19.075 19.075C18.175 19.975 17.1167 20.6875 15.9 21.2125C14.6833 21.7375 13.3833 22 12 22Z" fill="#DC143C"/>
                  </svg>
                </div>
                <p className="text-sm text-rea-snowgun-700">
                  By creating an account, you agree to the <a href="/terms" className="text-rea-red hover:text-rea-red/80 underline">Terms & Conditions</a> and <a href="/privacy" className="text-rea-red hover:text-rea-red/80 underline">Privacy Policy</a> of this service.
                </p>
              </div>
              
              <div className="pt-4">
                <Button 
                  type="submit" 
                  className="w-full bg-rea-red hover:bg-rea-red/90 text-white"
                  disabled={isLoading}
                >
                  {isLoading ? "Creating Account..." : "Create Account & Send Verification Email"}
                </Button>
              </div>
              
              <div className="text-center pt-2">
                <p className="text-sm text-rea-snowgun-500">
                  Already have an account?{" "}
                  <a href="/login" className="text-rea-red hover:text-rea-red/80 font-medium">
                    Log in
                  </a>
                </p>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Email Verification Sent */}
      {step === 1 && emailSent && (
        <Card className="border-rea-snowgun-200 shadow-sm">
          <CardHeader className="text-center">
            <div className="mx-auto w-16 h-16 rounded-full bg-rea-snowgun-50 flex items-center justify-center mb-4">
              <MailCheck className="h-8 w-8 text-rea-red" />
            </div>
            <CardTitle className="text-2xl font-bold text-rea-snowgun-800">Check your email</CardTitle>
            <CardDescription>
              We've sent a verification link to <strong>{email}</strong>
            </CardDescription>
          </CardHeader>
          <CardContent className="text-center">
            <p className="text-rea-snowgun-600 mb-6">
              Please check your inbox and click the verification link to continue.
              The link will expire in 24 hours.
            </p>
            
            <Button 
              onClick={handleVerifyEmail}
              className="bg-rea-red hover:bg-rea-red/90 text-white"
            >
              Simulate Email Verification
            </Button>
            
            <div className="mt-6 text-sm text-rea-snowgun-500">
              Didn't receive the email?{" "}
              <button className="text-rea-red hover:text-rea-red/80 font-medium">
                Resend verification email
              </button>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Step 2: Agency Profile */}
      {step === 2 && (
        <Card className="border-rea-snowgun-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-rea-snowgun-800">Agency Profile</CardTitle>
            <CardDescription>
              Please provide details about your real estate agency.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="agencyName">Agency Name*</Label>
                <Input
                  id="agencyName"
                  placeholder="Your Real Estate Agency Name"
                  required
                  className="bg-white border-rea-snowgun-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="agencyAddress">Agency Address*</Label>
                <Input
                  id="agencyAddress"
                  placeholder="Full street address"
                  required
                  className="bg-white border-rea-snowgun-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="agencyWebsite">Agency Website (optional)</Label>
                <Input
                  id="agencyWebsite"
                  placeholder="https://www.youragency.com"
                  className="bg-white border-rea-snowgun-200"
                />
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="contactName">Contact Person Name*</Label>
                  <Input
                    id="contactName"
                    placeholder="Full name"
                    required
                    className="bg-white border-rea-snowgun-200"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="phone">Phone Number*</Label>
                  <Input
                    id="phone"
                    placeholder="+1 (555) 123-4567"
                    required
                    className="bg-white border-rea-snowgun-200"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="contactEmail">Secondary Email*</Label>
                <Input
                  id="contactEmail"
                  type="email"
                  placeholder="contact@youragency.com"
                  required
                  className="bg-white border-rea-snowgun-200"
                />
                <p className="text-xs text-rea-snowgun-500">This email will receive inquiries from potential buyers</p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="propertyVolume">Estimated Property Volume*</Label>
                <select 
                  id="propertyVolume"
                  className="flex h-10 w-full rounded-md border border-input bg-white px-3 py-2 text-base focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 md:text-sm"
                  value={propertyVolume}
                  onChange={(e) => setPropertyVolume(e.target.value)}
                >
                  <option value="">Select property volume</option>
                  <option value="1-50">Up to 50 properties</option>
                  <option value="51-200">51 to 200 properties</option>
                  <option value="201-1000">201 to 1,000 properties</option>
                  <option value="1001-5000">1,001 to 5,000 properties</option>
                  <option value="5001-15000">5,001 to 15,000 properties</option>
                  <option value="15000+">Above 15,000 properties</option>
                </select>
                <p className="text-xs text-rea-snowgun-500">
                  This helps us prepare your account. Monthly charges are based on your actual active listings.
                </p>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="countries">Countries of Operation*</Label>
                <CountryAutocomplete
                  countries={allowedCountries}
                  value={selectedCountries}
                  onChange={setSelectedCountries}
                  placeholder="Select countries of operation"
                />
                <p className="text-xs text-rea-snowgun-500">
                  Select all countries where your agency operates. GPN platform countries and sanctioned countries are excluded.
                </p>
              </div>
            </form>
          </CardContent>
          <CardFooter className="flex justify-between pt-4 border-t border-rea-snowgun-100">
            <Button 
              variant="outline" 
              onClick={prevStep}
              className="border-rea-snowgun-200"
            >
              Back
            </Button>
            <Button 
              onClick={nextStep}
              className="bg-rea-red hover:bg-rea-red/90 text-white"
            >
              Next Step
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Step 3: Document Upload */}
      {step === 3 && (
        <Card className="border-rea-snowgun-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-rea-snowgun-800">Document Upload</CardTitle>
            <CardDescription>
              Please upload verification documents for your agency. Both documents are required.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="space-y-3">
                <Label htmlFor="idUpload" className="flex items-center">
                  Responsible Person's Government ID*
                  {idUploaded && <Check className="ml-2 h-4 w-4 text-green-600" />}
                </Label>
                <div 
                  className={`border-2 border-dashed rounded-lg p-6 text-center 
                    ${idUploaded ? 'border-green-400 bg-green-50' : 'border-rea-snowgun-200'}`}
                  onClick={() => document.getElementById('idUpload')?.click()}
                >
                  <div className="flex flex-col items-center justify-center cursor-pointer">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11 16V7.85L8.4 10.45L7 9L12 4L17 9L15.6 10.45L13 7.85V16H11ZM6 20C5.45 20 4.979 19.804 4.587 19.412C4.195 19.02 3.99933 18.5493 4 18V15H6V18H18V15H20V18C20 18.55 19.804 19.021 19.412 19.413C19.02 19.805 18.5493 20.0007 18 20H6Z" fill={idUploaded ? "#16A34A" : "#9CA3AF"}/>
                    </svg>
                    <p className="mt-2 text-sm font-medium text-rea-snowgun-700">
                      {idUploaded ? "ID uploaded successfully" : "Drag & drop your ID here, or click to browse"}
                    </p>
                    <p className="mt-1 text-xs text-rea-snowgun-500">
                      Accepted formats: JPG, PNG, PDF (max 5MB)
                    </p>
                  </div>
                  <input 
                    id="idUpload" 
                    type="file" 
                    className="hidden" 
                    accept=".jpg,.jpeg,.png,.pdf"
                    onChange={handleIdUpload}
                  />
                </div>
              </div>
              
              <div className="space-y-3">
                <Label htmlFor="licenseUpload" className="flex items-center">
                  Real Estate License or Sales Agency Agreement*
                  {licenseUploaded && <Check className="ml-2 h-4 w-4 text-green-600" />}
                </Label>
                <div 
                  className={`border-2 border-dashed rounded-lg p-6 text-center 
                    ${licenseUploaded ? 'border-green-400 bg-green-50' : 'border-rea-snowgun-200'}`}
                  onClick={() => document.getElementById('licenseUpload')?.click()}
                >
                  <div className="flex flex-col items-center justify-center cursor-pointer">
                    <svg width="48" height="48" viewBox="0 0 24 24" fill="none" xmlns="http://www.w3.org/2000/svg">
                      <path d="M11 16V7.85L8.4 10.45L7 9L12 4L17 9L15.6 10.45L13 7.85V16H11ZM6 20C5.45 20 4.979 19.804 4.587 19.412C4.195 19.02 3.99933 18.5493 4 18V15H6V18H18V15H20V18C20 18.55 19.804 19.021 19.412 19.413C19.02 19.805 18.5493 20.0007 18 20H6Z" fill={licenseUploaded ? "#16A34A" : "#9CA3AF"}/>
                    </svg>
                    <p className="mt-2 text-sm font-medium text-rea-snowgun-700">
                      {licenseUploaded ? "License uploaded successfully" : "Drag & drop your license here, or click to browse"}
                    </p>
                    <p className="mt-1 text-xs text-rea-snowgun-500">
                      Accepted format: PDF (max 10MB)
                    </p>
                  </div>
                  <input 
                    id="licenseUpload" 
                    type="file" 
                    className="hidden" 
                    accept=".pdf"
                    onChange={handleLicenseUpload}
                  />
                </div>
              </div>
              
              <div className="bg-rea-snowgun-50 p-4 rounded-lg border border-rea-snowgun-200">
                <h4 className="font-medium text-rea-snowgun-700 mb-2">Document Guidelines:</h4>
                <ul className="space-y-1 text-sm text-rea-snowgun-600">
                  <li>• All files must be clearly scanned and legible</li>
                  <li>• Documents must match the agency details provided</li>
                  <li>• Expired documents will not be accepted</li>
                  <li>• If verification fails, you'll receive an email with details</li>
                </ul>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between pt-4 border-t border-rea-snowgun-100">
            <Button 
              variant="outline" 
              onClick={prevStep}
              className="border-rea-snowgun-200"
            >
              Back
            </Button>
            <Button 
              onClick={nextStep}
              disabled={!idUploaded || !licenseUploaded}
              className={`${!idUploaded || !licenseUploaded ? 'opacity-60' : ''} bg-rea-red hover:bg-rea-red/90 text-white`}
            >
              Next Step
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Step 4: Payment Details */}
      {step === 4 && (
        <Card className="border-rea-snowgun-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-rea-snowgun-800">Payment Details</CardTitle>
            <CardDescription>
              Set up your payment method. Your card will not be charged until after verification approval.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="cardholderName">Cardholder Name*</Label>
                <Input
                  id="cardholderName"
                  placeholder="Name on card"
                  required
                  className="bg-white border-rea-snowgun-200"
                />
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="cardNumber">Card Number*</Label>
                <Input
                  id="cardNumber"
                  placeholder="1234 5678 9012 3456"
                  required
                  className="bg-white border-rea-snowgun-200"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="expiry">Expiry Date*</Label>
                  <Input
                    id="expiry"
                    placeholder="MM/YY"
                    required
                    className="bg-white border-rea-snowgun-200"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="cvv">CVV*</Label>
                  <Input
                    id="cvv"
                    placeholder="123"
                    required
                    className="bg-white border-rea-snowgun-200"
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="billingAddress">Billing Address*</Label>
                <Input
                  id="billingAddress"
                  placeholder="Street address"
                  required
                  className="bg-white border-rea-snowgun-200"
                />
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="city">City*</Label>
                  <Input
                    id="city"
                    placeholder="City"
                    required
                    className="bg-white border-rea-snowgun-200"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="zipCode">Zip/Postal Code*</Label>
                  <Input
                    id="zipCode"
                    placeholder="Zip code"
                    required
                    className="bg-white border-rea-snowgun-200"
                  />
                </div>
              </div>
              
              <div className="bg-rea-snowgun-50 p-4 rounded-lg border border-rea-snowgun-200">
                <h4 className="font-medium text-rea-snowgun-700 mb-2">Payment Information:</h4>
                <ul className="space-y-1 text-sm text-rea-snowgun-600">
                  <li>• Setup Fee: USD ${setupFee} (one-time charge based on your property volume)</li>
                  <li>• Monthly Fee: Charged based on your actual active listings each month</li>
                  <li>• Your card will only be charged after verification approval</li>
                  <li>• All payments are processed securely via Stripe</li>
                </ul>
              </div>
              
              <div className="flex items-start space-x-3">
                <Checkbox id="terms" className="mt-1" />
                <Label htmlFor="terms" className="text-sm font-normal cursor-pointer">
                  I agree to the <a href="/terms" className="text-rea-red underline">Terms & Conditions</a> of the REA GPN Publishing Portal, including listing requirements and data usage policies.
                </Label>
              </div>
              
              <div className="flex items-start space-x-3">
                <Checkbox id="privacy" className="mt-1" />
                <Label htmlFor="privacy" className="text-sm font-normal cursor-pointer">
                  I consent to the <a href="/privacy" className="text-rea-red underline">Privacy Policy</a> which explains how REA Group collects, uses, and stores my personal information.
                </Label>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between pt-4 border-t border-rea-snowgun-100">
            <Button 
              variant="outline" 
              onClick={prevStep}
              className="border-rea-snowgun-200"
            >
              Back
            </Button>
            <Button 
              onClick={nextStep}
              className="bg-rea-red hover:bg-rea-red/90 text-white"
            >
              Next Step
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}

      {/* Step 5: Terms & Conditions */}
      {step === 5 && (
        <Card className="border-rea-snowgun-200 shadow-sm">
          <CardHeader>
            <CardTitle className="text-2xl font-bold text-rea-snowgun-800">Terms & Conditions</CardTitle>
            <CardDescription>
              Please review and accept the terms before completing your registration.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-6">
              <div className="h-64 overflow-y-auto border rounded-md p-4 text-sm text-rea-snowgun-600 bg-white">
                <h4 className="font-medium text-rea-snowgun-800 mb-2">REA GPN Publishing Portal - Terms of Service</h4>
                <p className="mb-2">These Terms of Service govern your use of the REA GPN Publishing Portal provided by REA Group Ltd.</p>
                
                <h5 className="font-medium text-rea-snowgun-700 mt-4 mb-1">1. Acceptance of Terms</h5>
                <p className="mb-2">By accessing or using the REA GPN Publishing Portal, you agree to be bound by these Terms and all applicable laws and regulations.</p>
                
                <h5 className="font-medium text-rea-snowgun-700 mt-4 mb-1">2. Description of Service</h5>
                <p className="mb-2">The REA GPN Publishing Portal allows real estate agencies to publish and manage property listings across REA Group's network of international property portals.</p>
                
                <h5 className="font-medium text-rea-snowgun-700 mt-4 mb-1">3. Listing Requirements</h5>
                <p className="mb-2">All property listings submitted through the Portal must be accurate, lawful, and comply with REA Group's content standards. REA Group reserves the right to remove any listing that violates these standards.</p>
                
                <h5 className="font-medium text-rea-snowgun-700 mt-4 mb-1">4. Pricing and Payment</h5>
                <p className="mb-2">Users agree to pay all fees associated with their account. Fees are based on the number of active property listings and may include setup fees and monthly charges as outlined in the pricing schedule.</p>
                
                <h5 className="font-medium text-rea-snowgun-700 mt-4 mb-1">5. Intellectual Property</h5>
                <p className="mb-2">All content provided on the Portal, including logos, text, graphics, and software, is the property of REA Group and is protected by intellectual property laws.</p>
                
                <h5 className="font-medium text-rea-snowgun-700 mt-4 mb-1">6. Privacy Policy</h5>
                <p className="mb-2">Your use of the Portal is also governed by our Privacy Policy, which outlines how we collect, use, and protect your personal information.</p>
                
                <h5 className="font-medium text-rea-snowgun-700 mt-4 mb-1">7. Termination</h5>
                <p className="mb-2">REA Group reserves the right to terminate or suspend access to the Portal at any time, without prior notice, for conduct that violates these Terms.</p>
                
                <p className="mt-4">Last updated: June 1, 2023</p>
              </div>
              
              <div className="flex items-start space-x-3">
                <Checkbox id="acceptTerms" className="mt-1" />
                <Label htmlFor="acceptTerms" className="text-sm font-normal cursor-pointer">
                  I have read, understood, and agree to the <a href="/terms" className="text-rea-red underline">Terms & Conditions</a> and <a href="/privacy" className="text-rea-red underline">Privacy Policy</a> of the REA GPN Publishing Portal.
                </Label>
              </div>
              
              <div className="flex items-start space-x-3">
                <Checkbox id="dataProcessing" className="mt-1" />
                <Label htmlFor="dataProcessing" className="text-sm font-normal cursor-pointer">
                  I consent to REA Group processing my personal data in accordance with the Privacy Policy for the purpose of providing the service.
                </Label>
              </div>
              
              <div className="flex items-start space-x-3">
                <Checkbox id="marketingConsent" className="mt-1" />
                <Label htmlFor="marketingConsent" className="text-sm font-normal cursor-pointer">
                  I would like to receive marketing communications from REA Group about related products and services. (Optional)
                </Label>
              </div>
            </div>
          </CardContent>
          <CardFooter className="flex justify-between pt-4 border-t border-rea-snowgun-100">
            <Button 
              variant="outline" 
              onClick={prevStep}
              className="border-rea-snowgun-200"
            >
              Back
            </Button>
            <Button 
              onClick={nextStep}
              className="bg-rea-red hover:bg-rea-red/90 text-white"
            >
              Complete Registration
              <ChevronRight className="ml-1 h-4 w-4" />
            </Button>
          </CardFooter>
        </Card>
      )}
    </div>
  );
};

export default SignUpForm;
