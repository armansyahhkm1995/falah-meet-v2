import type { LucideIcon } from "lucide-react";

type AnimatedIconProps = {
  icon: LucideIcon;
  size?: number;
  color?: string;
  className?: string;
  /** Dipertahankan agar pemanggil lama tetap kompatibel; ikon prototipe ini statis. */
  isHovered?: boolean;
  trigger?: string;
};

/// Ikon statis berbasis Lucide (pengganti paket Fiticon yang hanya ada di registry internal).
export function AnimatedIcon({ icon: Icon, size = 20, color, className }: AnimatedIconProps) {
  return <Icon aria-hidden size={size} color={color} className={className} />;
}
