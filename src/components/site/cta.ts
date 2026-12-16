import { cn } from "@/lib/utils";

const variants = {
  red: "bg-red text-chalk shadow-[0_8px_25px_rgba(229,9,20,0.18)] hover:bg-red-bright",
  outline: "border border-white/35 bg-white/[0.02] text-chalk hover:border-chalk hover:bg-white/10",
};

const sizes = {
  sm: "min-h-11 px-4 text-xs",
  md: "min-h-12 px-5 text-[13px]",
};

/** Square uppercase call-to-action links of the public site. Forms keep the shared Button. */
export function ctaVariants({
  variant = "red",
  size = "md",
  className,
}: { variant?: keyof typeof variants; size?: keyof typeof sizes; className?: string } = {}) {
  return cn(
    "inline-flex items-center justify-center gap-2.5 whitespace-nowrap font-bold uppercase tracking-wide transition-colors duration-150 [&_svg]:size-4 [&_svg]:shrink-0",
    variants[variant],
    sizes[size],
    className,
  );
}
