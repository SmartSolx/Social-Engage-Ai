import React from "react";

export function Card({
  children,
  className = "",
  hover = false,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
}) {
  return (
    <div
      className={`glass-card rounded-2xl p-6 ${hover ? "glass-card-hover" : ""} ${className}`}
    >
      {children}
    </div>
  );
}

export function Badge({
  children,
  variant = "default",
  className = "",
}: {
  children: React.ReactNode;
  variant?: "default" | "cyan" | "indigo" | "emerald" | "amber" | "rose";
  className?: string;
}) {
  const styles: Record<string, string> = {
    default: "bg-slate-800/80 text-slate-300 border-slate-700/80",
    cyan: "bg-cyan-500/10 text-cyan-300 border-cyan-500/30",
    indigo: "bg-indigo-500/15 text-indigo-300 border-indigo-500/30",
    emerald: "bg-emerald-500/10 text-emerald-300 border-emerald-500/30",
    amber: "bg-amber-500/10 text-amber-300 border-amber-500/30",
    rose: "bg-rose-500/10 text-rose-300 border-rose-500/30",
  };
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${styles[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

export function Button({
  children,
  variant = "primary",
  size = "md",
  className = "",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: "primary" | "secondary" | "ghost" | "danger";
  size?: "sm" | "md" | "lg";
}) {
  const variants: Record<string, string> = {
    primary:
      "bg-gradient-to-r from-cyan-500 via-indigo-500 to-violet-500 text-white shadow-lg shadow-indigo-500/20 hover:brightness-110 disabled:opacity-50",
    secondary:
      "bg-slate-800/80 text-slate-100 border border-slate-700/80 hover:bg-slate-800 hover:border-cyan-500/40 disabled:opacity-50",
    ghost: "text-slate-300 hover:text-white hover:bg-white/5 disabled:opacity-50",
    danger:
      "bg-rose-500/15 text-rose-300 border border-rose-500/30 hover:bg-rose-500/25 disabled:opacity-50",
  };

  const sizes: Record<string, string> = {
    sm: "px-3 py-1.5 text-xs rounded-lg",
    md: "px-4 py-2.5 text-sm rounded-xl",
    lg: "px-6 py-3 text-sm rounded-full",
  };

  return (
    <button
      {...props}
      className={`inline-flex items-center justify-center gap-2 font-medium transition-all cursor-pointer disabled:cursor-not-allowed ${variants[variant]} ${sizes[size]} ${className}`}
    >
      {children}
    </button>
  );
}
