import { SessionGuard } from "@/components/auth/SessionGuard";
import { RoomShell } from "@/components/room/RoomShell";

export default function RoomPage() {
  return (
    <SessionGuard>
      <RoomShell />
    </SessionGuard>
  );
}
