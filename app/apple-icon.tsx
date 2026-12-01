import { renderAppIcon } from "@/lib/app-icon";

/** iOS home-screen icon (Add to Home Screen). Next adds the <link rel="apple-touch-icon">. */
export const size = { width: 180, height: 180 };
export const contentType = "image/png";

export default function AppleIcon() {
  return renderAppIcon(180, "apple");
}
