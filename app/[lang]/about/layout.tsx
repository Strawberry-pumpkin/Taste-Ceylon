import { AppChrome } from "@/components/layout/AppChrome";

export default function AboutLayout({ children }: LayoutProps<"/[lang]/about">) {
  return <AppChrome>{children}</AppChrome>;
}
