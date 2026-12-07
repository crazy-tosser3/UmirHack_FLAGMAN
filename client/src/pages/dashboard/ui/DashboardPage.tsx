import { Outlet } from "react-router-dom";
import { useAuth } from "@shared/auth/auth-service";
import { DashboardModule } from "./DashboardModule";
import ExpiringBatches from "./modules/ExpiringBatches";
import FastActions from "./modules/FastActions";
import HotOffers from "./modules/HotOffers";
import { StopList } from "./StopList";

export const DashboardPage = () => {
  const { user } = useAuth();
  const isSupplier = user?.role === "supplier";

  return (
    <div className="flex flex-col gap-6">
      <DashboardModule>
        <Outlet />
      </DashboardModule>

      {!isSupplier && (
        <div className="grid gap-6 lg:grid-cols-3">
          <DashboardModule>
            <HotOffers />
          </DashboardModule>
          <DashboardModule>
            <StopList />
          </DashboardModule>
          <DashboardModule>
            {user?.role !== "employee" ? <ExpiringBatches /> : <FastActions />}
          </DashboardModule>
        </div>
      )}
    </div>
  );
};
