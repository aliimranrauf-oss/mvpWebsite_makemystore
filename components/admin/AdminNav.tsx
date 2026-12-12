import Link from "next/link";
import { logoutAction } from "@/app/admin/actions";

const ITEMS = [
  { href: "/admin", label: "Leads", key: "leads" },
  { href: "/admin/inbox", label: "Inbox", key: "inbox" },
  { href: "/admin/compose", label: "Compose", key: "compose" },
];

export default function AdminNav({ active }: { active: "leads" | "inbox" | "compose" }) {
  return (
    <nav className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3 text-sm">
      <div className="flex gap-2">
        {ITEMS.map((i) => (
          <Link
            key={i.key}
            href={i.href}
            className={`rounded-full px-4 py-2 font-medium ${
              active === i.key ? "bg-mint text-white" : "text-muted hover:text-ink"
            }`}
          >
            {i.label}
          </Link>
        ))}
      </div>
      <form action={logoutAction}>
        <button className="rounded-full px-4 py-2 font-medium text-muted hover:text-ink">Log out</button>
      </form>
    </nav>
  );
}
