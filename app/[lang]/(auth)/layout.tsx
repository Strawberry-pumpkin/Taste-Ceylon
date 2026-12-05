export default function AuthLayout({ children }: LayoutProps<"/[lang]">) {
  // Photo banner over the form on phones; form left, photo panel right on desk. No TabBar or TopNav.
  return <div className="flex min-h-dvh flex-1 flex-col">{children}</div>;
}
