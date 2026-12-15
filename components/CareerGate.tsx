"use client";

import { useEffect, useState, type ReactNode } from "react";
import { isCareerBlockedClient } from "@/lib/geo";

/** null until the browser has checked, then true/false. Hidden until known. */
export function useCareerAllowed(): boolean | null {
  const [allowed, setAllowed] = useState<boolean | null>(null);
  useEffect(() => {
    setAllowed(!isCareerBlockedClient());
  }, []);
  return allowed;
}

/** Shows its children only to visitors outside Pakistan, Afghanistan, Bangladesh and the UK. */
export default function CareerGate({ children }: { children: ReactNode }) {
  return useCareerAllowed() ? <>{children}</> : null;
}
