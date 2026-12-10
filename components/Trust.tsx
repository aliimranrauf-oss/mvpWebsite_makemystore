import { trustPoints as points } from "@/lib/data";
import FeatureCard from "./FeatureCard";

export default function Trust() {
  return (
    <section className="border-t border-border">
      <div className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
        <div className="grid gap-10 lg:grid-cols-[0.8fr_1.2fr] lg:gap-16">
          <div>
            <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
              It's your project, from day one
            </h2>
            <p className="mt-4 text-muted">
              Plenty of agencies keep a hand on the wheel after delivery. This
              one doesn't.
            </p>
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            {points.map((p, i) => (
              <FeatureCard key={p.title} i={i} title={p.title}>
                {p.desc}
              </FeatureCard>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
