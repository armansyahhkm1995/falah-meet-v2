"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { getInitials } from "@/lib/meeting";
import { cn } from "@/lib/utils";

type UserAvatarProps = {
  name: string;
  picture?: string | null;
  className?: string;
  fallbackClassName?: string;
};

/// Avatar pengguna dengan foto profil SSO dan fallback inisial bergradasi Falah.
export function UserAvatar({ name, picture, className, fallbackClassName }: UserAvatarProps) {
  return (
    <Avatar className={cn("after:border-sky-200/60", className)}>
      {picture && <AvatarImage src={picture} alt={name} />}
      <AvatarFallback
        className={cn(
          "bg-(image:--falah-gradient) font-semibold text-white",
          fallbackClassName,
        )}
      >
        {getInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
