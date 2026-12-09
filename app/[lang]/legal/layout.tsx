import { AppChrome } from "@/components/layout/AppChrome";

export default function LegalLayout({ children }: LayoutProps<"/[lang]/legal">) {
  return <AppChrome>{children}</AppChrome>;
}
