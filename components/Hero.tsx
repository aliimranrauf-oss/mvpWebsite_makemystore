"use client";

import { Fragment, useState } from "react";
import Image from "next/image";
import { motion } from "framer-motion";
import { ArrowRight, Sparkles, Zap, ShieldCheck, Github, ImagePlus, Briefcase, FileText, Mail, Linkedin } from "lucide-react";
import CountUp from "./CountUp";
import CareerGate from "./CareerGate";

const HEADLINE = "AI Chatbots That Answer Customers 24/7, Book Appointments & Sound Like You".split(" ");

const container = {
  hidden: {},
  show: {
    transition: { staggerChildren: 0.12, delayChildren: 0.05 },
  },
};

const fadeUp = {
  hidden: { y: 22 },
  show: {
    y: 0,
    transition: { duration: 0.6, ease: [0.22, 1, 0.36, 1] },
  },
};

export default function Hero() {
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <section id="top" className="relative overflow-hidden bg-bg">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-40 left-1/2 h-[520px] w-[820px] -translate-x-1/2 rounded-full bg-mint/10 blur-[120px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -right-40 top-40 h-[380px] w-[380px] rounded-full bg-cyan/10 blur-[120px]"
      />

      <div className="relative z-10 mx-auto grid max-w-content items-center gap-14 px-5 pb-16 pt-14 sm:px-8 sm:pt-20 lg:grid-cols-[1.05fr_0.95fr] lg:gap-10 lg:pb-24 lg:pt-24">
        <motion.div variants={container} initial="hidden" animate="show">
          <motion.span
            variants={fadeUp}
            className="mb-5 inline-flex items-center gap-1.5 rounded-full bg-mint/10 px-3 py-1.5 text-xs font-semibold text-mint"
          >
            <Sparkles size={12} />
            AI Chatbot + Google + Website
          </motion.span>

          <h1 className="text-balance font-display text-3xl font-bold leading-[1.12] text-ink sm:text-5xl lg:text-[3.4rem]">
            {HEADLINE.map((word, i) => (
              <Fragment key={i}>
                <span className="hero-word" style={{ animationDelay: `${150 + i * 80}ms` }}>
                  {word === "24/7," ? (
                    <>
                      <span className="relative inline-block text-mint">
                        24/7
                        <svg
                          className="absolute -bottom-1.5 left-0 w-full"
                          height="8"
                          viewBox="0 0 120 8"
                          fill="none"
                          preserveAspectRatio="none"
                          aria-hidden="true"
                        >
                          <path
                            className="hero-underline"
                            pathLength={1}
                            d="M2 5.5C20 1 40 1 60 4C80 7 100 2 118 3"
                            stroke="#2E9E48"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                        </svg>
                      </span>
                      ,
                    </>
                  ) : (
                    word
                  )}
                </span>{" "}
              </Fragment>
            ))}
          </h1>

          <motion.p
            variants={fadeUp}
            className="mt-6 max-w-[52ch] text-base leading-relaxed text-muted sm:text-lg"
          >
            We build smart AI chatbots for your website and WhatsApp that reply
            in your brand voice, book appointments, and let you control prices
            and information from a simple dashboard — no coding needed. We can
            also set up your Google Business Profile and website so customers
            find you easily. You own everything from day one.
          </motion.p>

          <motion.div
            variants={fadeUp}
            className="mt-9 flex flex-col gap-3 sm:flex-row sm:items-center"
          >
            <a
              href="/contact"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-mint px-6 py-3.5 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
            >
              Get a free setup check
              <ArrowRight size={16} />
            </a>
            <a
              href="#how-it-works"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-border bg-surface px-6 py-3.5 text-sm font-semibold text-ink transition-colors hover:border-mint/60 hover:text-mint"
            >
              See how it works
              <Sparkles size={15} />
            </a>
          </motion.div>

          <CareerGate>
            <motion.div
              variants={fadeUp}
              className="mt-8 max-w-xl rounded-xl2 border border-mint/30 bg-mint/5 p-5"
            >
              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-mint/10 text-mint">
                  <Briefcase size={18} />
                </span>
                <h2 className="font-display text-lg font-semibold text-ink">Career Building</h2>
              </div>
              <ul className="mt-4 grid gap-2.5 sm:grid-cols-3">
                <li className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2.5 text-sm font-medium text-ink">
                  <FileText size={16} className="shrink-0 text-mint" aria-hidden="true" />
                  Write CV
                </li>
                <li className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2.5 text-sm font-medium text-ink">
                  <Mail size={16} className="shrink-0 text-mint" aria-hidden="true" />
                  Cover Letter
                </li>
                <li className="flex items-center gap-2 rounded-lg bg-surface px-3 py-2.5 text-sm font-medium text-ink">
                  <Linkedin size={16} className="shrink-0 text-mint" aria-hidden="true" />
                  LinkedIn Optimisation
                </li>
              </ul>
              <a
                href="/contact?service=career-building#order-form"
                className="mt-4 inline-flex items-center justify-center gap-2 rounded-full bg-ink px-5 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.02]"
              >
                Get a quote
                <ArrowRight size={16} />
              </a>
            </motion.div>
          </CareerGate>

          <motion.dl
            variants={fadeUp}
            className="mt-10 grid grid-cols-3 gap-3 sm:max-w-md sm:gap-4"
          >
            <div className="flex items-center gap-2 sm:gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint/10 text-mint sm:h-9 sm:w-9">
                <Zap size={16} />
              </span>
              <div>
                <dt className="whitespace-nowrap font-display text-base font-semibold text-ink sm:text-lg">
                  <CountUp prefix="48–" to={72} suffix="h" />
                </dt>
                <dd className="text-[11px] leading-tight text-muted sm:text-xs">MVP delivery</dd>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-mint/10 text-mint sm:h-9 sm:w-9">
                <ShieldCheck size={16} />
              </span>
              <div>
                <dt className="whitespace-nowrap font-display text-base font-semibold text-ink sm:text-lg">
                  <CountUp to={100} suffix="%" />
                </dt>
                <dd className="text-[11px] leading-tight text-muted sm:text-xs">Code ownership</dd>
              </div>
            </div>
            <div className="flex items-center gap-2 sm:gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface2 text-ink sm:h-9 sm:w-9">
                <Github size={16} />
              </span>
              <div>
                <dt className="whitespace-nowrap font-display text-base font-semibold text-ink sm:text-lg">
                  <CountUp from={24} to={0} />
                </dt>
                <dd className="text-[11px] leading-tight text-muted sm:text-xs">Vendor lock-in</dd>
              </div>
            </div>
          </motion.dl>
        </motion.div>

        <div className="hero-image-in relative mx-auto w-full max-w-lg lg:mx-0 lg:max-w-none">
          <div className="hero-image-float">
          {!imgFailed && (
            <Image
              src="/hero-visual.png"
              alt="MakeMyStore dashboard preview with AI assistant"
              width={1536}
              height={1024}
              priority
              sizes="(min-width: 1024px) 40vw, 90vw"
              onError={() => setImgFailed(true)}
              className="h-auto w-full"
            />
          )}

          {imgFailed && (
            <div className="flex aspect-[6/5] w-full flex-col items-center justify-center gap-3 rounded-xl2 border-2 border-dashed border-border bg-surface2 p-8 text-center">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-mint/10 text-mint">
                <ImagePlus size={22} />
              </span>
              <p className="font-display text-sm font-semibold text-ink">
                Hero image goes here
              </p>
              <p className="max-w-[30ch] text-xs leading-relaxed text-muted">
                Add your dashboard/robot graphic as{" "}
                <code className="rounded bg-surface px-1.5 py-0.5 text-ink">
                  hero-visual.png
                </code>{" "}
                to the <code className="rounded bg-surface px-1.5 py-0.5 text-ink">/public</code> folder.
                Recommended size: 1200×1000px, transparent background.
              </p>
            </div>
          )}
          </div>
        </div>
      </div>
    </section>
  );
}
