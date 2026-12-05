import { Suspense } from "react";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";
import { PageShell } from "@/components/layout/PageShell";
import { getMessages } from "@/lib/i18n/server";

type Params = PageProps<"/[lang]/bookings/[id]">["params"];

export default async function BookingConfirmedPage(props: PageProps<"/[lang]/bookings/[id]">) {
  return (
    <PageShell title={(await getMessages()).pages.bookingConfirmed}>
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
