import { ArrowRight } from "lucide-react";

/** "Order now" button pinned to the bottom of a pricing card. */
export default function OrderButton({ href, plan, className, label = "Order now" }: { href: string; plan: string; className: string; label?: string }) {
  return (
    <div className="mt-auto pt-6">
      <a
        href={href}
        aria-label={`${label}: ${plan}`}
        className={`inline-flex w-full items-center justify-center gap-2 rounded-full px-4 py-3 text-sm font-semibold transition-transform hover:scale-[1.02] ${className}`}
      >
        {label}
        <ArrowRight size={16} />
      </a>
    </div>
  );
}
