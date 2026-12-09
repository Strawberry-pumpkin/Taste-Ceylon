import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { RequireSession, loginHref } from "@/components/auth/RequireSession";
import { LearnerLive } from "@/components/live/LearnerLive";
import type { LiveClass } from "@/content/classes";
import { getLiveClass } from "@/lib/live-class";
import { auth, entitlements } from "@/lib/services";

type Params = PageProps<"/[lang]/live/[id]">["params"];

const LOADING = <div className="min-h-dvh flex-1 bg-live-bg" />;

export default function LiveClassPage(props: PageProps<"/[lang]/live/[id]">) {
  return (
    <Suspense fallback={LOADING}>
      <LiveClassGate params={props.params} />
    </Suspense>
  );
}

async function LiveClassGate({ params }: { params: Params }) {
  const { id } = await params;
  const liveClass = await getLiveClass(id);
  if (!liveClass) notFound();

  return (
    <RequireSession signInHref={loginHref(`/live/${liveClass.id}`)}>
      <BookedOnly liveClass={liveClass} />
    </RequireSession>
  );
}

/** Only people with a booking may watch; everyone else is sent to the class page. */
async function BookedOnly({ liveClass }: { liveClass: LiveClass }) {
  const session = await auth.getSession();
  if (!session || !(await entitlements.canJoin(session.userId, liveClass.id))) {
    redirect(`/classes/${liveClass.id}`);
  }
  return <LearnerLive liveClass={liveClass} />;
}
