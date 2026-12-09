import { Suspense } from "react";
import { notFound, redirect } from "next/navigation";
import { StudioNav } from "@/components/layout/StudioNav";
import { CookLive } from "@/components/live/CookLive";
import { getLiveClass } from "@/lib/live-class";
import { auth } from "@/lib/services";

type Params = PageProps<"/[lang]/studio/live/[id]">["params"];

const LOADING = <div className="min-h-dvh flex-1 bg-live-bg" />;

export default function HostLiveClassPage(props: PageProps<"/[lang]/studio/live/[id]">) {
  // The (cook) layout has already checked for a signed-in cook.
  return (
    <Suspense fallback={LOADING}>
      <HostLiveClass params={props.params} />
    </Suspense>
  );
}

async function HostLiveClass({ params }: { params: Params }) {
  const { id } = await params;
  const liveClass = await getLiveClass(id);
  if (!liveClass) notFound();

  // A cook can only host their own class.
  const session = await auth.getSession();
  if (session?.userId !== liveClass.cookUserId) redirect("/studio");

  // The floating nav is only on this screen: the other studio pages have their own header.
  return (
    <>
      <StudioNav />
      <div className="flex min-w-0 flex-1 flex-col desk:pt-24">
        <CookLive liveClass={liveClass} />
      </div>
    </>
  );
}
