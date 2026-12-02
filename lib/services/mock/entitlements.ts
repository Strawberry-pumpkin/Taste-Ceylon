import type { Entitlements } from "../entitlements";

/**
 * Lets every signed-in person in, so the live screen works before bookings exist.
 * TODO: read the booking (status "paid") once payments writes it. Do not ship this.
 */
export const mockEntitlements: Entitlements = {
  async canJoin() {
    return true;
  },
};
