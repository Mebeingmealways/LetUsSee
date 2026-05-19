import type { ReactNode } from "react";
import { NavBar } from "./NavBar";
import { BottomNav } from "./BottomNav";
import { NationBackdrop } from "./NationBackdrop";

interface AppShellProps {
  children: ReactNode;
  hideNav?: boolean;
}

export function AppShell({ children, hideNav = false }: AppShellProps) {
  return (
    <div className="relative min-h-dvh text-white">
      <NationBackdrop />
      <div className="relative z-10 flex min-h-dvh flex-col">
        {!hideNav && <NavBar />}
        <main className="flex-1 pb-24 md:pb-10">{children}</main>
        {!hideNav && <BottomNav />}
      </div>
    </div>
  );
}

/** Centered, responsive page container. Pages wrap their inner content with this. */
export function Page({
  children,
  size = "md",
}: {
  children: ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const max =
    size === "sm" ? "max-w-md" : size === "lg" ? "max-w-3xl" : size === "xl" ? "max-w-5xl" : "max-w-xl";
  return (
    <div className={`mx-auto w-full ${max} px-4 pt-2 sm:px-6 sm:pt-4`}>
      {children}
    </div>
  );
}
