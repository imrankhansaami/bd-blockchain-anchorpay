"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { Sidebar } from "@/components/dashboard/sidebar";
import { Topbar } from "@/components/dashboard/topbar";
import { useRequireAuth } from "@/lib/auth";

export function DashboardShell({ children }: { children: React.ReactNode }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const pathname = usePathname();
  const router = useRouter();
  const { loading, user } = useRequireAuth();

  useEffect(() => {
    if (loading || !user) return;
    const isOps = user.role === "admin" || user.role === "ops";
    if (isOps && pathname.startsWith("/dashboard")) {
      router.replace("/admin");
    }
  }, [loading, user, pathname, router]);

  if (loading) {
    return (
      <div data-theme="anchor" className="grid min-h-screen place-items-center bg-sand">
        <div className="flex items-center gap-2 text-sm text-base-content/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Loading workspace…
        </div>
      </div>
    );
  }

  if (!user) return null;

  const isOps = user.role === "admin" || user.role === "ops";
  if (isOps && pathname.startsWith("/dashboard")) {
    return (
      <div data-theme="anchor" className="grid min-h-screen place-items-center bg-sand">
        <div className="flex items-center gap-2 text-sm text-base-content/50">
          <Loader2 className="h-4 w-4 animate-spin" /> Opening operations console…
        </div>
      </div>
    );
  }

  return (
    <div data-theme="anchor" className="min-h-screen bg-[#f4f7f5]">
      <Sidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      <div className="lg:pl-[248px]">
        <Topbar onMenu={() => setSidebarOpen(true)} />
        <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
