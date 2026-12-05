/**
 * Marks a class live or not live, for the screens that list live classes (Home, Profile,
 * Admin "Live now"). Server only. The video itself does not depend on it.
 */
export interface LiveSessions {
  /** Called as the signed-in cook who owns the class. */
  setLive(classId: string, live: boolean): Promise<void>;
}
