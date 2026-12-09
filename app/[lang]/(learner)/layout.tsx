import { AppChrome } from "@/components/layout/AppChrome";

export default function LearnerLayout({ children }: LayoutProps<"/[lang]">) {
  // TopNav on desk, TabBar on phones. TabBar hides itself on Live, Checkout and Booking confirmed.
  return <AppChrome>{children}</AppChrome>;
}
