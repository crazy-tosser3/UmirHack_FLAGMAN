import { useAuth } from "@shared/auth/auth-service";
import { Navigate } from "react-router-dom";

export const DashboardIndex = () => {
  const { user } = useAuth();

  return <Navigate to={user?.role === "supplier" ? "supplier/plans" : "dishes"} replace />;
};
