"use client";

import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { AnimatedIcon } from "@/components/ui/animated-icon";
import { LogOut as logoutLight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { UserAvatar } from "@/components/ui/user-avatar";
import { vmeetApi, type CurrentUser } from "@/services/vmeetApi";

const PROVIDER_LABELS: Record<NonNullable<CurrentUser["provider"]>, string> = {
  sderp: "SD-ERP",
  google: "Google",
  dev: "Mode pengembangan",
};

export function ProfileMenu({ user }: { user: CurrentUser }) {
  const queryClient = useQueryClient();
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const handleLogout = async () => {
    setIsLoggingOut(true);
    try {
      await vmeetApi.logout();
    } finally {
      // Cache dibuang dan history diganti, agar Back tidak menampilkan halaman akun sebelumnya.
      queryClient.clear();
      window.location.replace("/login");
    }
  };

  return (
    <Popover>
      <PopoverTrigger
        render={
          <button
            type="button"
            aria-label={`Akun ${user.name}`}
            className="flex size-9 cursor-pointer items-center justify-center rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/50"
          />
        }
      >
        <UserAvatar name={user.name} picture={user.picture} className="size-9" fallbackClassName="text-sm" />
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 gap-4 rounded-3xl p-4 shadow-xl shadow-sky-900/10">
        <div className="flex items-center gap-3">
          <UserAvatar name={user.name} picture={user.picture} className="size-12 shrink-0" fallbackClassName="text-lg" />
          <div className="min-w-0">
            <p className="truncate font-medium">{user.name}</p>
            {user.email && <p className="truncate text-sm text-muted-foreground">{user.email}</p>}
            <p className="mt-0.5 text-xs text-muted-foreground">Masuk lewat {PROVIDER_LABELS[user.provider]}</p>
          </div>
        </div>
        <Button variant="outline" size="lg" className="h-10 w-full gap-2 rounded-full" disabled={isLoggingOut} onClick={handleLogout}>
          <AnimatedIcon icon={logoutLight} size={18} trigger="hover" />
          {isLoggingOut ? "Keluar..." : "Keluar"}
        </Button>
      </PopoverContent>
    </Popover>
  );
}
