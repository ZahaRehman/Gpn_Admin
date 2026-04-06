
import React from "react";
import PageLayout from "@/components/layout/PageLayout";
import Dashboard from "@/components/dashboard/Dashboard";
import { Button } from "@/components/ui/button";
import { Link } from "react-router-dom";
import { Building, Upload } from "lucide-react";

const DashboardPage = () => {
  return (
    <PageLayout title="">
      <Dashboard />
    </PageLayout>
  );
};

export default DashboardPage;
