// Browser-safe services (lib/services/index.ts is server only: it reads cookies).
// Swap mock implementations for real ones here (e.g. Supabase) once they exist.

import { mockScanHistory } from "./mock/scan-history";
import type { ScanHistory } from "./scan-history";

export const scanHistory: ScanHistory = mockScanHistory;
