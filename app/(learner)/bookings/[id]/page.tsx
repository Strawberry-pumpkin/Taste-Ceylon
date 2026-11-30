import { redirect } from "next/navigation";
import { PageShell } from "@/components/layout/PageShell";
import { auth } from "@/lib/services";

export default async function BookingConfirmedPage(props: PageProps<"/bookings/[id]">) {
  const { id } = await props.params;
  const session = await auth.getSession();
  if (!session) redirect(`/login?next=${encodeURIComponent(`/bookings/${id}`)}`);

  return <PageShell title="Booking confirmed">{id}</PageShell>;
}
