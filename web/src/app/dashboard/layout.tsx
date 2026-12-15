import { redirect } from "next/navigation";
import { getSessionContext } from "@/lib/auth";
import { getUserUsageSummary } from "@/lib/db/store";
import { DashboardShell } from "@/components/DashboardShell";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await getSessionContext();
  if (!ctx) {
    redirect("/login?next=/dashboard");
  }

  const usage = getUserUsageSummary(ctx.user.id);

  return (
    <DashboardShell
      user={{
        id: ctx.user.id,
        email: ctx.user.email,
        fullName: ctx.user.fullName,
        role: ctx.user.role,
      }}
      planName={usage.planName}
      used={usage.used}
      limit={usage.limit}
    >
      {children}
    </DashboardShell>
  );
}
