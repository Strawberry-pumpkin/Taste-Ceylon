import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { VerifyForm } from "@/components/auth/VerifyForm";
import { fill } from "@/lib/i18n/format";
import { getMessages } from "@/lib/i18n/server";
import { isSupabaseConfigured, safeNextPath } from "@/lib/supabase/config";

export default function VerifyEmailPage(props: PageProps<"/[lang]/verify">) {
  return (
    <Suspense fallback={null}>
      <VerifyContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function VerifyContent({
  searchParams,
}: {
  searchParams: PageProps<"/[lang]/verify">["searchParams"];
}) {
  const [params, messages] = await Promise.all([searchParams, getMessages()]);
  const t = messages.auth.verify;
  const email = typeof params.email === "string" ? params.email : "";
  const wants = params.wants === "teach" ? "teach" : "learn";
  const name = typeof params.name === "string" ? params.name : "";
  const nextRaw = typeof params.next === "string" ? params.next : "/";

  return (
    <AuthFrame
      title={t.title}
      subtitle={email ? fill(t.subtitleEmail, { email }) : t.subtitle}
      photoSrc="/dhal.jpg"
      photoAlt={t.photoAlt}
      backHref="/signup"
      backLabel={t.back}
    >
      <VerifyForm
        email={email}
        wants={wants}
        name={name}
        nextPath={safeNextPath(nextRaw, "/")}
        supabaseReady={isSupabaseConfigured()}
      />
    </AuthFrame>
  );
}
