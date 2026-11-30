import { Suspense } from "react";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";
import { PageShell } from "@/components/layout/PageShell";

type Params = PageProps<"/bookings/[id]">["params"];

export default function BookingConfirmedPage(props: PageProps<"/bookings/[id]">) {
  return (
    <PageShell title="Booking confirmed">
      <Suspense fallback={null}>
        <BookingConfirmedDetail params={props.params} />
      </Suspense>
    </PageShell>
  );
}

async function BookingConfirmedDetail({ params }: { params: Params }) {
  const { id } = await params;
  return <RequireSession signInHref={loginHref(`/bookings/${id}`)}>{id}</RequireSession>;
}
