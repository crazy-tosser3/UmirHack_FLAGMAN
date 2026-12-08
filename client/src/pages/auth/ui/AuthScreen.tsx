import { cn } from "@lib/utils";
import { PageTitle } from "@shared/page-title";
import { NavLink, useLocation } from "react-router-dom";
import { LoginForm } from "./LoginForm";
import { SignupForm } from "./SignupForm";

const TABS = [
  { path: "/login", label: "Вход" },
  { path: "/signup", label: "Регистрация ресторана" },
];

export const AuthScreen = () => {
  const { pathname } = useLocation();
  const isSignup = pathname.startsWith("/signup");

  return (
    <div className="flex flex-col gap-7">
      <PageTitle title={isSignup ? "Создать ресторан" : "Вход"} />

      <div role="tablist" aria-label="Вход или регистрация" className="grid grid-cols-2 gap-1 rounded-lg border border-line bg-sunken p-1 text-sm">
        {TABS.map((tab) => (
          <NavLink
            key={tab.path}
            to={tab.path}
            role="tab"
            aria-selected={
              tab.path === "/signup" ? isSignup : pathname.startsWith("/login")
            }
            className={({ isActive }) =>
              cn(
                "rounded-md px-3 py-2 text-center transition-colors",
                isActive ? "bg-surface text-fg shadow-sm" : "text-muted hover:text-fg",
              )
            }
          >
            {tab.label}
          </NavLink>
        ))}
      </div>

      {isSignup ? <SignupForm /> : <LoginForm />}
    </div>
  );
};
