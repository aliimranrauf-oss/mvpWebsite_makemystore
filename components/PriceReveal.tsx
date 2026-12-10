"use client";

import { MotionConfig, motion } from "framer-motion";
import type { ReactNode } from "react";

/** Scroll-in animation for one pricing card; `index` staggers cards in a grid. */
export default function PriceReveal({ children, index }: { children: ReactNode; index: number }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        className="h-full"
        initial={{ opacity: 0, y: 48, scale: 0.94 }}
        whileInView={{ opacity: 1, y: 0, scale: 1 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: (index % 4) * 0.12 }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
