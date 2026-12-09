import { BsBrightnessHigh, BsMoon } from "react-icons/bs";
import { toggleTheme, useIsDark } from "../layout/Theme";

type ThemeToggleProps = {
  className?: string;
};

// The plain look (no background), used when no className is given
const DEFAULT_CLASS =
  "flex cursor-pointer items-center justify-center text-[#121212]";

// The sun / moon button that switches between light and dark mode.
// It uses the same Theme.ts as the More card, so every copy of it stays in
// step: the sun shows in light mode and the moon in dark mode.
const ThemeToggle = ({ className = DEFAULT_CLASS }: ThemeToggleProps) => {
  const isDark = useIsDark();

  return (
    <button
      type="button"
      onClick={toggleTheme}
      aria-label={isDark ? "Switch to light mode" : "Switch to dark mode"}
      aria-pressed={isDark}
      className={className}
    >
      {isDark ? (
        <BsMoon aria-hidden="true" className="size-4" />
      ) : (
        <BsBrightnessHigh aria-hidden="true" className="size-4" />
      )}
    </button>
  );
};

export default ThemeToggle;
