import { Suspense } from "react";
import { AuthFrame } from "@/components/auth/AuthFrame";
import { SignupForm } from "@/components/auth/SignupForm";
import { isSupabaseConfigured, safeNextPath } from "@/lib/supabase/config";

export default function SignUpPage(props: PageProps<"/signup">) {
  return (
    <Suspense fallback={null}>
      <SignUpContent searchParams={props.searchParams} />
    </Suspense>
  );
}

async function SignUpContent({
  searchParams,
}: {
  searchParams: PageProps<"/signup">["searchParams"];
}) {
  const params = await searchParams;
  const roleParam = typeof params.role === "string" ? params.role : undefined;
  const completeOAuth = params.complete === "1";
  const nextRaw = typeof params.next === "string" ? params.next : "/";
  const initialWants = roleParam === "cook" || roleParam === "teach" ? "teach" : "learn";

  return (
    <AuthFrame
      title={completeOAuth ? "One quick step" : "Join Rasa"}
      subtitle={
        completeOAuth
          ? "Tell us whether you are joining to learn Sri Lankan cooking or teach your own classes."
          : "Create your learner or cook account. Your profile stores your role and language."
      }
      photoSrc="/hoppers.jpg"
      photoAlt="Crisp Sri Lankan egg hoppers with sambol"
      photoCaption="Learn authentic Sri Lankan dishes or share your kitchen with learners worldwide."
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
