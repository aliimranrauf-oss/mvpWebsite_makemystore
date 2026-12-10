import { howItWorksSteps as steps } from "@/lib/data";
import FeatureCard from "./FeatureCard";

export default function HowItWorks() {
  return (
    <section id="how-it-works" className="mx-auto max-w-content px-5 py-20 sm:px-8 sm:py-28">
      <div className="max-w-xl">
        <h2 className="font-display text-3xl font-semibold text-ink sm:text-4xl">
          How it works
        </h2>
        <p className="mt-4 text-muted">Four steps, start to finish.</p>
      </div>

      <ol className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
        {steps.map((s, i) => (
          <li key={s.n}>
            <FeatureCard i={i} badge={s.n} title={s.title}>
              {s.desc}
            </FeatureCard>
          </li>
        ))}
      </ol>
    </section>
  );
}
