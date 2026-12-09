import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { LoginForm } from "@/components/auth/LoginForm";
import { getMessages } from "@/lib/i18n/server";
import { isSupabaseConfigured, safeNextPath } from "@/lib/supabase/config";

export default async function LogInPage(props: PageProps<"/[lang]/login">) {
  const t = (await getMessages()).auth.login;
  return (
    <AuthFrame
      title={t.title}
      subtitle={t.subtitle}
      photoSrc="/rice.jpg"
      photoAlt={t.photoAlt}
    >
      <Suspense fallback={null}>
        <LoginContent searchParams={props.searchParams} />
      </Suspense>
    </AuthFrame>
  );
}

async function LoginContent({
  searchParams,
}: {
  searchParams: PageProps<"/[lang]/login">["searchParams"];
}) {
  const params = await searchParams;
  const nextRaw = typeof params.next === "string" ? params.next : "/profile";
  const initialError = typeof params.error === "string" ? params.error : undefined;

  return (
    <LoginForm
      nextPath={safeNextPath(nextRaw, "/profile")}
      initialError={initialError}
      supabaseReady={isSupabaseConfigured()}
    />
  );
}
