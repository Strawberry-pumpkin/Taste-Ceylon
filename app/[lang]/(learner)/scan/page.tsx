import { Suspense } from "react";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";
import { PageShell } from "@/components/layout/PageShell";
import { DishScanner } from "@/components/scan/DishScanner";
import { getMessages } from "@/lib/i18n/server";
import { auth } from "@/lib/services";
import { userScansLeft } from "@/lib/services/scan-quota";
import { scanDish } from "./actions";

export default function ScanADishPage() {
  return (
    <PageShell>
      {/* Scanning needs an account (the proxy redirects too; this is the server-side check). */}
      <Suspense fallback={null}>
        <RequireSession signInHref={loginHref("/scan")}>
          <Scanner />
        </RequireSession>
      </Suspense>
    </PageShell>
  );
}

async function Scanner() {
  const [session, t] = await Promise.all([auth.getSession(), getMessages()]);
  let quota = null;
  try {
    quota = session ? await userScansLeft(session) : null;
  } catch (error) {
    // The scan action still enforces the limit; only the "scans left" line is missing.
    console.error("[scan] could not read the scan allowance", error);
  }
  return <DishScanner title={t.scan.title} scan={scanDish} quota={quota} />;
}
