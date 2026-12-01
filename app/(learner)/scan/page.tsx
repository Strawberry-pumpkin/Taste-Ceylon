import { Suspense } from "react";
import { PageShell } from "@/components/layout/PageShell";
import { DishScanner } from "@/components/scan/DishScanner";
import { auth } from "@/lib/services";
import { guestScansLeft, userScansLeft } from "@/lib/services/scan-quota";
import { scanDish } from "./actions";

export default function ScanADishPage() {
  return (
    <PageShell>
      {/* The scanner shows at once; the scan allowance (a per-request read) streams in. */}
      <Suspense fallback={<DishScanner title="Scan a dish" scan={scanDish} />}>
        <Scanner />
      </Suspense>
    </PageShell>
  );
}

async function Scanner() {
  const session = await auth.getSession();
  let quota = null;
  try {
    quota = session ? await userScansLeft(session) : await guestScansLeft();
  } catch (error) {
    // The scan action still enforces the limit; only the "scans left" line is missing.
    console.error("[scan] could not read the scan allowance", error);
  }
  return <DishScanner title="Scan a dish" scan={scanDish} quota={quota} />;
}
