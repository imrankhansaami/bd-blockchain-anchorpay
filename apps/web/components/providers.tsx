"use client";

import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ScrollProgress } from "@/components/scroll-progress";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <AuthProvider>
      <SmoothScroll>
        {children}
        <ScrollProgress />
        <Toaster
          position="top-right"
          richColors
          closeButton
          toastOptions={{
            className: "font-sans",
            style: { borderRadius: "12px" },
          }}
        />
      </SmoothScroll>
    </AuthProvider>
  );
}
