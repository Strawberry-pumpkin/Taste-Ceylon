import { PageShell } from "@/components/layout/PageShell";
import { DishScanner } from "@/components/scan/DishScanner";

// TODO: pass the server action once actions.ts exists: <DishScanner scan={scanDish} />
export default function ScanADishPage() {
  return (
    <PageShell title="Scan a dish">
      <DishScanner />
    </PageShell>
  );
}
