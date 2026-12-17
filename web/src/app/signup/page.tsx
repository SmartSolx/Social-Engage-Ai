import { SocialAuthCard } from "@/components/SocialAuthCard";

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  return (
    <div className="min-h-screen flex items-center justify-center bg-[#030612] hero-glow px-4 py-12">
      <SocialAuthCard nextUrl={params.next || "/dashboard"} initialError={params.error || ""} />
    </div>
  );
}
