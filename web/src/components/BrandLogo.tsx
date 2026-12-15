import Link from "next/link";

export function BrandLogo({
  href = "/",
  size = "md",
}: {
  href?: string;
  size?: "sm" | "md" | "lg";
}) {
  const iconSize = size === "sm" ? 26 : size === "lg" ? 36 : 30;
  const textClass =
    size === "sm" ? "text-sm" : size === "lg" ? "text-xl" : "text-base";

  return (
    <Link href={href} className="inline-flex items-center gap-2.5 group focus:outline-none">
      <svg
        viewBox="0 0 24 24"
        width={iconSize}
        height={iconSize}
        fill="none"
        aria-hidden="true"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
      >
        <defs>
          <linearGradient id="seLogoGrad" x1="2" y1="2" x2="22" y2="22" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#1E1B4B" />
            <stop offset="50%" stopColor="#4F46E5" />
            <stop offset="100%" stopColor="#06B6D4" />
          </linearGradient>
        </defs>
        <rect x="1.5" y="1.5" width="21" height="21" rx="6.5" fill="url(#seLogoGrad)" />
        <path
          d="M8.4 6.2H15.6C17.2 6.2 18.4 7.4 18.4 9V13.4C18.4 15 17.2 16.2 15.6 16.2H10.6L6.6 18.8L7.6 15.9C6.4 15.4 5.6 14.5 5.6 13.4V9C5.6 7.4 6.8 6.2 8.4 6.2Z"
          fill="#FFFFFF"
        />
        <path
          d="M11.8 8.3L12.7 10.6L15 11.5L12.7 12.4L11.8 14.7L10.9 12.4L8.6 11.5L10.9 10.6L11.8 8.3Z"
          fill="url(#seLogoGrad)"
        />
        <circle cx="15.6" cy="8.7" r="1" fill="url(#seLogoGrad)" />
      </svg>
      <span className={`font-semibold tracking-tight text-white ${textClass}`}>
        Social Engage <span className="text-cyan-400">AI</span>
      </span>
    </Link>
  );
}
