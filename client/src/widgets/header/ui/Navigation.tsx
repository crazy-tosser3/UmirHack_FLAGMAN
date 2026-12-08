import { navigation } from "@lib/config";
import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import { useAuth } from "@shared/auth/auth-service";
import { NavLink } from "react-router-dom";

export const Navigation = ({ onNavigate }: { onNavigate?: () => void }) => {
  const { user } = useAuth();

  if (!user) return null;

  const isSaas = Boolean(user.restaurantId);

  const groups = navigation
    .filter((group) => group.role.includes(user.role))
    .map((group) => ({
      ...group,
      navs: group.navs.filter(
        (nav) => (!nav.saasOnly || isSaas) && (!nav.selfHostedOnly || !isSaas),
      ),
    }))
    .filter((group) => group.navs.length > 0);

  return (
    <nav className="flex flex-col gap-6">
      {groups.map((group) => (
        <section key={group.categoryName} className="flex flex-col gap-1">
          <h2 className="mb-1 px-2.5 text-xs text-faint">{group.categoryName}</h2>
          {group.navs.map((nav) => (
            <NavLink
              key={nav.path}
              to={nav.path}
              end
              onClick={onNavigate}
              className={({ isActive }) =>
                cn(
                  "flex h-9 items-center gap-2.5 rounded-lg px-2.5 text-sm transition-colors",
                  isActive ? "bg-lav-soft text-fg" : "text-muted hover:bg-sunken hover:text-fg",
                )
              }
            >
              <nav.ico {...ico} className="shrink-0" />
              <span className="truncate">{nav.title}</span>
            </NavLink>
          ))}
        </section>
      ))}
    </nav>
  );
};
