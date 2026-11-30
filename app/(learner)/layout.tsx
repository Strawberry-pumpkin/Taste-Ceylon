export default function LearnerLayout({ children }: LayoutProps<"/">) {
  // TabBar (phones) and TopNav (desk) go here once components/layout has them.
  // Live, Checkout and Booking confirmed must hide the TabBar.
  return <>{children}</>;
}
