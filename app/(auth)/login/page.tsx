import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { LoginForm } from "@/components/auth/LoginForm";
import { isSupabaseConfigured, safeNextPath } from "@/lib/supabase/config";

export default function LogInPage(props: PageProps<"/login">) {
  return (
    <AuthFrame
      title="Welcome back"
      subtitle="Log in to book live classes, save recipes, or open Chef studio."
      photoSrc="/rice.jpg"
      photoAlt="Sri Lankan rice and curry served with sambol"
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
  searchParams: PageProps<"/login">["searchParams"];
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
