import { AppChrome } from "@/components/layout/AppChrome";

export default function LegalLayout({ children }: LayoutProps<"/legal">) {
  return <AppChrome>{children}</AppChrome>;
}
