import { Suspense, type ReactNode } from "react";
import { Footer } from "./Footer";
import { FooterGate } from "./FooterGate";
import { TabBar, TabBarView } from "./TabBar";
import { TopNav } from "./TopNav";

/**
 * TopNav (desk) + page + Footer + TabBar (phones). Content clears the floating nav on desk.
 * Footer hides on Live; TabBar hides on Live, Checkout and Booking confirmed.
 */
export function AppChrome({ children }: { children: ReactNode }) {
  return (
    <>
      <TopNav />
      <div className="flex min-w-0 flex-1 flex-col desk:pt-24">{children}</div>
      {/* Fallback null: on routes whose path is only known at request time the footer
          streams in, rather than flashing on Live and then disappearing. */}
      <Suspense fallback={null}>
        <FooterGate>
          <Footer />
        </FooterGate>
      </Suspense>
      <Suspense fallback={<TabBarView pathname={null} />}>
        <TabBar />
      </Suspense>
    </>
  );
}
