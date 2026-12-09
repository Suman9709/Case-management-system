import { createBrowserRouter, Navigate } from "react-router-dom";
import LoginPage from "@/Pages/LoginPage";
import LawyerAdminDashboard from "@/Pages/LawyerAdminDashboard";
import CaseDetailsPage from "@/Pages/CaseDetailsPage";
import { Customerlayout } from "@/Layout/CustomerLayout";

export const router = createBrowserRouter([
  { path: "/", element: <LoginPage /> },
  { element: <Customerlayout />, children: [
    { path: "/dashboard", element: <LawyerAdminDashboard /> },
    { path: "/cases/:id", element: <CaseDetailsPage /> },
    { path: "/", element: <Navigate to="/dashboard" replace /> },
  ] },
  { path: "*", element: <Navigate to="/" replace /> },
]);
