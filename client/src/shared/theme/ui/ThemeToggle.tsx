import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import { LuMoon, LuSun } from "react-icons/lu";
import { useThemeStore } from "../model/ThemeStore";

export const ThemeToggle = ({ className }: { className?: string }) => {
  const dark = useThemeStore((state) => state.theme === "dark");
  const toggle = useThemeStore((state) => state.toggle);
  const label = dark ? "Включить светлую тему" : "Включить тёмную тему";

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn("btn btn-ghost btn-icon", className)}
    >
      {dark ? <LuSun {...ico} /> : <LuMoon {...ico} />}
    </button>
  );
};
