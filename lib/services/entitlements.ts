/** Who may watch a class. Bookings are written by the payments work; video only reads them. */
export interface Entitlements {
  canJoin(userId: string, classId: string): Promise<boolean>;
}
