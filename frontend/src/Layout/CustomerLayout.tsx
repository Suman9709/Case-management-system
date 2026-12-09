import { useQuery } from "@tanstack/react-query";
import { Navigate, Outlet } from "react-router-dom";
import { api } from "@/lib/api";

export const Customerlayout = () => {
  const profile = useQuery({ queryKey: ["profile"], queryFn: api.profile, retry: false });
  if (profile.isPending) return <div className="page-loading">Opening your workspace…</div>;
  if (profile.isError) return <Navigate to="/" replace />;
  return <Outlet />;
};
