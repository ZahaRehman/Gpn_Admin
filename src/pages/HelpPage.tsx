
import React from "react";
import PageLayout from "@/components/layout/PageLayout";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { HelpCircle, Mail, MessageSquare, FileText, BookOpen, ExternalLink } from "lucide-react";

const HelpPage = () => {
  return (
    <PageLayout 
      title="Help Center"
      description="Find resources and support for using the REA GPN Publishing Portal"
    >
      <Card className="border-gray-200 shadow-sm mb-6">
        <CardContent className="p-6">
            <h2 className="text-xl font-medium text-gray-900 mb-4">Contact Support</h2>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <p className="text-gray-600">
                Need assistance with your account or have questions about using the platform? Our support team is here to help.
              </p>
              
              <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                <h3 className="font-medium text-gray-800 mb-2">Support Hours</h3>
                <p className="text-sm text-gray-600">Monday - Friday: 9am - 6pm AEST</p>
                <p className="text-sm text-gray-600">Saturday: 10am - 2pm AEST</p>
                <p className="text-sm text-gray-600">Sunday: Closed</p>
              </div>
              
              <div className="flex flex-col space-y-3">
                <div className="flex items-center gap-3">
                  <Mail className="h-5 w-5 text-gray-500" />
                  <span className="text-gray-800">george@ayla-app.com</span>
                </div>
            </div>
              
            </div>
            </div>
        </CardContent>
      </Card>
      

    </PageLayout>
  );
};

export default HelpPage;
