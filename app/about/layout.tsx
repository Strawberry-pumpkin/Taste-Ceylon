import { AppChrome } from "@/components/layout/AppChrome";

export default function AboutLayout({ children }: LayoutProps<"/about">) {
  return <AppChrome>{children}</AppChrome>;
}
