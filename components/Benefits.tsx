import { Code2, Github, Unlock, Timer, MessagesSquare, LayoutGrid } from "lucide-react";
import { benefits } from "@/lib/data";
import FeatureCard from "./FeatureCard";

const icons = [Code2, Github, Unlock, Timer, MessagesSquare, LayoutGrid];
const items = benefits.map((b, i) => ({ ...b, icon: icons[i] }));

export default function Benefits() {
  return (
    <section className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
      <div className="max-w-xl">
        <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
          What you get, every time
        </h2>
        <p className="mt-4 text-muted">
          Regardless of which service you pick, these hold true.
        </p>
      </div>

      <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item, idx) => (
          <FeatureCard key={item.title} i={idx} icon={item.icon} title={item.title}>
            {item.desc}
          </FeatureCard>
        ))}
      </div>
    </section>
  );
}
