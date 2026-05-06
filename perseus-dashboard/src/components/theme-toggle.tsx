"use client";

import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import { useEffect, useState } from "react";
import { cn } from "@/lib/utils";

export function ThemeToggle({ className }: { className?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);
  if (!mounted) return null;

  const isDark = theme === "dark";

  return (
    <button
      onClick={() => setTheme(isDark ? "light" : "dark")}
      className={cn(
        "relative w-11 h-6 rounded-full transition-colors duration-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-sidebar-ring",
        isDark ? "bg-sidebar-primary/80" : "bg-sidebar-foreground/20",
        className
      )}
      aria-label="Toggle dark mode"
    >
      <span
        className={cn(
          "absolute top-0.5 left-0.5 w-5 h-5 rounded-full flex items-center justify-center transition-all duration-300",
          isDark ? "translate-x-5 bg-sidebar-primary-foreground" : "translate-x-0 bg-sidebar-foreground/70"
        )}
      >
        {isDark
          ? <Moon className="w-3 h-3 text-sidebar" />
          : <Sun className="w-3 h-3 text-sidebar-foreground" />
        }
      </span>
    </button>
  );
}
