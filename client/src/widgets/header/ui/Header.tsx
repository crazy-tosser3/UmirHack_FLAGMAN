import { navigation } from "@lib/config";
import { roleLabels } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { ThemeToggle } from "@shared/theme";
import { NavLink, useLocation } from "react-router-dom";
import { MobileMenu } from "./MobileMenu";

const pageTitle = (pathname: string) => {
  if (pathname.startsWith("/profile")) return "Профиль";

  const match = navigation
    .flatMap((group) => group.navs)
    .filter((nav) => pathname === nav.path || pathname.startsWith(nav.path + "/"))
    .sort((a, b) => b.path.length - a.path.length)[0];

  return match?.title ?? "Pantry";
};

export const Header = () => {
  const { user, restaurants, switchRestaurant } = useAuth();
  const { pathname } = useLocation();

  return (
    <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b border-line bg-page px-4 sm:px-6 lg:px-8">
      <MobileMenu />
      <p className="min-w-0 flex-1 truncate font-display text-base font-medium">{pageTitle(pathname)}</p>

      {user && (
        <div className="flex items-center gap-1">
          {restaurants.length > 1 && (
            <select
              aria-label="Ресторан"
              value={user.restaurantId ?? restaurants[0]?.id}
              onChange={(e) => void switchRestaurant(e.target.value)}
              className="hidden h-9 max-w-44 cursor-pointer rounded-lg border border-line bg-surface px-2 text-sm sm:block"
            >
              {restaurants.map((restaurant) => (
                <option key={restaurant.id} value={restaurant.id}>
                  {restaurant.name}
                </option>
              ))}
            </select>
          )}

          <ThemeToggle />

          <NavLink
            to="/profile"
            className="flex h-9 items-center gap-2.5 rounded-lg px-2 transition-colors hover:bg-sunken"
          >
            <span className="grid size-7 place-items-center rounded-full bg-lav-soft text-xs font-medium text-lav-ink">
              {user.name.trim().charAt(0).toUpperCase()}
            </span>
            <span className="hidden min-w-0 flex-col text-left leading-tight sm:flex">
              <span className="max-w-40 truncate text-sm">{user.name}</span>
              <span className="text-xs text-muted">{roleLabels[user.role]}</span>
            </span>
          </NavLink>
        </div>
      )}
    </header>
  );
};
