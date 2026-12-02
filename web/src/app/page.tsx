import { SessionGuard } from "@/components/auth/SessionGuard";
import { HomeShell } from "@/components/home/HomeShell";

export default function HomePage() {
  return (
    <SessionGuard>
      <HomeShell />
    </SessionGuard>
  );
}
