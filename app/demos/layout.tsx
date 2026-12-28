import type { Metadata } from "next";
import "./demos.css";
export const metadata: Metadata = { title: "Demo store", robots: { index: false, follow: false } };
export default function Layout({ children }: { children: React.ReactNode }) { return children; }
