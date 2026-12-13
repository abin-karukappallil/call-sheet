"use client";

import Link from "next/link";
import { useMemo, useSyncExternalStore } from "react";
import { FileWarning, Printer } from "lucide-react";
import { deserializeSheet } from "@/lib/call-sheet";
import { Button } from "@/components/ui/button";
import { SheetPreview } from "./sheet-preview";
import { SiteHeader } from "./site-header";

function subscribe(onChange: () => void) {
  window.addEventListener("hashchange", onChange);
  return () => window.removeEventListener("hashchange", onChange);
}

export function SharedSheet() {
  const fragment = useSyncExternalStore(subscribe, () => window.location.hash.slice(1), () => null);
  const sheet = useMemo(() => fragment ? deserializeSheet(fragment) : null, [fragment]);

  return (
    <>
      <SiteHeader>
        {sheet && <Button type="button" variant="outline" onClick={() => window.print()}>
          <Printer size={16} /> Print
        </Button>}
      </SiteHeader>
      <main id="main-content" className="page-width shared-page">
        <h1 className="sr-only">Shared call sheet</h1>
        {sheet ? (
          <>
            <p className="shared-label print:hidden">Shared call sheet · Read only</p>
            <SheetPreview sheet={sheet} />
          </>
        ) : (
          <div className="editor-card shared-message">
            {fragment === null ? <p role="status">Opening call sheet…</p> : (
              <>
                <div className="section-icon"><FileWarning size={19} aria-hidden="true" /></div>
                <h2>This share link is invalid</h2>
                <p>Ask the sender for a new link or open the editor to create your own sheet.</p>
                <Button asChild className="w-fit">
                  <Link href="/">Open editor</Link>
                </Button>
              </>
            )}
          </div>
        )}
      </main>
    </>
  );
}
