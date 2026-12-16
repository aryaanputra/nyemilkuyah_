import React from "react";
import { Navigate } from "react-router-dom";
import { useAuth } from "@/context/AuthContext";

const HOME_BY_ROLE = {
  owner: "/dashboard/owner",
  admin: "/dashboard/admin",
  kasir: "/dashboard/kasir",
  customer: "/",
};

export default function ProtectedRoute({ children, roles }) {
  const { user } = useAuth();

  if (user === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#FAF6F0]">
        <div className="h-10 w-10 rounded-full border-4 border-[#D9531E]/30 border-t-[#D9531E] animate-spin" />
      </div>
    );
  }
  if (user === false) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={HOME_BY_ROLE[user.role] || "/"} replace />;
  }
  return children;
}

export { HOME_BY_ROLE };
