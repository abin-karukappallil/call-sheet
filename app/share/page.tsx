import type { Metadata } from "next";
import { SharedSheet } from "@/components/shared-sheet";

export const metadata: Metadata = {
  title: "Shared Call Sheet",
  robots: { index: false, follow: false },
};

export default function SharePage() {
  return <SharedSheet />;
}
