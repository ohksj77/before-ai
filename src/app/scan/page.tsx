import type { Metadata } from "next";
import { Scanner } from "./Scanner";

export const metadata: Metadata = { title: "분석 중", robots: { index: false } };

export default function ScanPage() {
  return <Scanner />;
}
