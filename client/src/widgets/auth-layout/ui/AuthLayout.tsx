import { ThemeToggle } from "@shared/theme";
import { Outlet } from "react-router-dom";

export const AuthLayout = () => (
  <div className="flex min-h-dvh flex-col px-6 py-6 sm:px-12">
    <div className="flex items-center justify-between">
      <span className="font-display text-lg font-medium">Pantry</span>
      <ThemeToggle />
    </div>

    <div className="mx-auto flex w-full max-w-sm flex-1 flex-col justify-center py-10">
      <Outlet />
    </div>
  </div>
);
