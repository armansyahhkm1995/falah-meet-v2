"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { FiticonProvider } from "fiticon";
import { useState, type ReactNode } from "react";
import { TooltipProvider } from "@/components/ui/tooltip";

export function Providers({ children }: { children: ReactNode }) {
  const [queryClient] = useState(() => new QueryClient());
  return (
    <QueryClientProvider client={queryClient}>
      {/* Ikon dimuat dari public/fiticon (hasil `npx fiticon pull essential`), bukan S3 kantor,
          agar tetap tampil di luar jaringan kantor/VPN dan saat deploy. */}
      <FiticonProvider assetBaseUrl="/fiticon">
        <TooltipProvider>{children}</TooltipProvider>
      </FiticonProvider>
    </QueryClientProvider>
  );
}
