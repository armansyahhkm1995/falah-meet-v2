import type { Metadata } from "next";
import { LoginShell } from "@/components/login/LoginShell";

export const metadata: Metadata = { title: "Masuk · Vmeet" };

export default function LoginPage() {
  return <LoginShell />;
}
