import { NavLink } from "react-router-dom";
import { Navigation } from "./Navigation";

export const Sidebar = () => (
  <aside className="sticky top-0 hidden h-dvh flex-col gap-8 border-r border-line bg-surface px-3 py-5 lg:flex">
    <NavLink to="/" className="rounded-lg px-2.5 font-display text-lg font-medium">
      Pantry
    </NavLink>
    <div className="min-h-0 flex-1 overflow-y-auto">
      <Navigation />
    </div>
  </aside>
);
