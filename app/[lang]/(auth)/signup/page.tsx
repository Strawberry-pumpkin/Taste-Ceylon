import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { SignupForm } from "@/components/auth/SignupForm";
import { getMessages } from "@/lib/i18n/server";
import { isSupabaseConfigured, safeNextPath } from "@/lib/supabase/config";

export default function SignUpPage(props: PageProps<"/[lang]/signup">) {
  return (
    <Suspense fallback={null}>
      <SignUpContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function SignUpContent({
  searchParams,
}: {
  searchParams: PageProps<"/[lang]/signup">["searchParams"];
}) {
  const [params, messages] = await Promise.all([searchParams, getMessages()]);
  const t = messages.auth.signup;
  const roleParam = typeof params.role === "string" ? params.role : undefined;
  const completeOAuth = params.complete === "1";
  const nextRaw = typeof params.next === "string" ? params.next : "/";
  const initialWants = roleParam === "cook" || roleParam === "teach" ? "teach" : "learn";

  return (
    <AuthFrame
      title={completeOAuth ? t.completeTitle : t.title}
      subtitle={completeOAuth ? t.completeSubtitle : t.subtitle}
      photoSrc="/hoppers.jpg"
      photoAlt={t.photoAlt}
      photoCaption={t.caption}
    >
      <SignupForm
        initialWants={initialWants}
        nextPath={safeNextPath(nextRaw, "/")}
        completeOAuth={completeOAuth}
        supabaseReady={isSupabaseConfigured()}
      />
    </AuthFrame>
  );
}
