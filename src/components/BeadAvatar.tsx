import clsx from "clsx";
type BeadAvatarProps = {
  bead: {
    english_name: string;
    image_url: string | null;
    category: string;
  };
  size?: "sm" | "md" | "lg";
  className?: string;
};

const sizeClasses = {
  sm: "h-8 w-8",
  md: "h-12 w-12",
  lg: "h-16 w-16",
};

const categoryFallback: Record<string, string> = {
  "Rose Quartz": "from-rose-100 via-pink-300 to-rose-500",
  Amethyst: "from-violet-100 via-purple-400 to-indigo-700",
  "Tiger Eye": "from-amber-200 via-yellow-700 to-stone-950",
  Agate: "from-slate-100 via-cyan-400 to-teal-800",
  Fluorite: "from-emerald-100 via-teal-300 to-violet-500",
  Accessory: "from-zinc-50 via-zinc-300 to-zinc-600",
  Other: "from-champagne via-white to-jade",
};

export function BeadAvatar({ bead, size = "md", className }: BeadAvatarProps) {
  if (bead.image_url) {
    return (
      <span
        className={clsx(
          "block overflow-hidden rounded-full border border-white/80 bg-white shadow-sm",
          sizeClasses[size],
          className,
        )}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={bead.image_url} alt={bead.english_name} className="h-full w-full object-cover" />
      </span>
    );
  }

  return (
    <span
      className={clsx(
        "block rounded-full border border-white/80 bg-gradient-to-br shadow-sm",
        categoryFallback[bead.category] || categoryFallback.Other,
        sizeClasses[size],
        className,
      )}
      aria-label={bead.english_name}
    />
  );
}
