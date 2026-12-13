import { Clapperboard } from "lucide-react";
import Link from "next/link";
import type { ReactNode } from "react";

export function SiteHeader({ children }: { children?: ReactNode }) {
  return (
    <>
      <a href="#main-content" className="skip-link">Skip to content</a>
      <header className="site-header print:hidden">
        <div className="page-width header-inner">
          <Link className="brand" href="/">
            <span className="brand-icon"><Clapperboard size={19} strokeWidth={2} aria-hidden="true" /></span>
            <span>Call Sheet</span>
          </Link>
          {children}
        </div>
      </header>
    </>
  );
}
