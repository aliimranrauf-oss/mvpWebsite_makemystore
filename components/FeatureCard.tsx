import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { themeAt } from "@/lib/card-theme";

/**
 * Site-wide card: coloured title band (same colour as the card's tick marks)
 * with a white title, then a soft tinted body. `i` picks the colour in the
 * order green, blue, gold, dark green, so neighbouring cards differ.
 */
export default function FeatureCard({
  i = 0,
  icon: Icon,
  badge,
  title,
  children,
  className = "",
}: {
  i?: number;
  icon?: LucideIcon;
  /** Short text shown in a pill before the title, e.g. a step number. */
  badge?: string;
  title: ReactNode;
  children?: ReactNode;
  className?: string;
}) {
  const th = themeAt(i);
  return (
    <div
      className={`flex h-full flex-col overflow-hidden rounded-xl2 border shadow-sm transition-all hover:-translate-y-0.5 hover:shadow-lg ${th.card} ${th.text} ${className}`}
    >
      <div className={`flex items-center gap-3 px-5 py-4 sm:px-6 ${th.head}`}>
        {Icon && (
          <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white/20 text-white">
            <Icon size={18} />
          </span>
        )}
        {badge && (
          <span className="inline-flex h-9 min-w-9 shrink-0 items-center justify-center rounded-full bg-white/20 px-2 font-display text-sm font-semibold text-white">
            {badge}
          </span>
        )}
        <h3 className="font-display text-base font-semibold leading-snug sm:text-lg">{title}</h3>
      </div>
      <div className={`flex-1 p-5 text-sm leading-relaxed sm:p-6 ${th.sub}`}>{children}</div>
    </div>
  );
}
