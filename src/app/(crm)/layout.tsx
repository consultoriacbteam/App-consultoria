import { requireOwner } from "@/server/auth/session";
import { AppShell } from "@/components/app-shell";

export const dynamic = "force-dynamic";

export default async function CrmLayout({ children }: { children: React.ReactNode }) {
  const { user, business } = await requireOwner();
  return <AppShell businessName={business.name} userName={user.name}>{children}</AppShell>;
}
