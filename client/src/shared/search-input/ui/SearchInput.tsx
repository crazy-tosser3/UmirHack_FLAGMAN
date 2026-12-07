import { ico } from "@lib/icon";
import { cn } from "@lib/utils";
import { LuSearch } from "react-icons/lu";

interface SearchInputProps {
  value: string;
  onChange: (value: string) => void;
  placeholder: string;
  className?: string;
}

export const SearchInput = ({ value, onChange, placeholder, className }: SearchInputProps) => (
  <div className={cn("relative min-w-48 flex-1", className)}>
    <LuSearch {...ico} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
    <input
      type="text"
      aria-label={placeholder}
      placeholder={placeholder}
      value={value}
      onChange={(e) => onChange(e.target.value)}
      className="input pl-9"
    />
  </div>
);
