import { redirect } from "next/navigation";
import { requireAuthenticatedUser } from "@/lib/auth";
import { getAdminOverview } from "@/lib/db/store";
import { AdminDashboardClient } from "@/components/AdminDashboardClient";

export default async function AdminPage() {
  const ctx = await requireAuthenticatedUser();
  if (ctx.user.role !== "admin") {
    redirect("/dashboard");
  }

  const overview = getAdminOverview();
  return <AdminDashboardClient initialOverview={overview} />;
}
