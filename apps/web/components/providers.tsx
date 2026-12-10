"use client";

import { Toaster } from "sonner";
import { AuthProvider } from "@/lib/auth";
import { SmoothScroll } from "@/components/smooth-scroll";
import { ScrollProgress } from "@/components/scroll-progress";
import { ThemeProvider } from "@/components/theme-provider";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <ThemeProvider>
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
    </ThemeProvider>
  );
}
