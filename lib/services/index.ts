import type { Auth } from "./auth";
import { mockAuth } from "./mock/auth";

// Swap mock implementations for real ones here once vendors are chosen.
export const auth: Auth = mockAuth;
