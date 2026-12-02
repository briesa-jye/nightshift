import DashboardShell from "@/components/DashboardShell";
import "./platform.css";

// The platform is signed-in, client-driven UI, so it opts out of instant-navigation validation.
export const instant = false;

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
