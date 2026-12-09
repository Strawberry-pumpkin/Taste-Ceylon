import { AuthFrame } from "@/components/auth/AuthFrame";
import { getMessages } from "@/lib/i18n/server";
import { NewPasswordForm } from "@/components/auth/ResetForm";

export default async function NewPasswordPage() {
  const t = (await getMessages()).auth.reset;
  return (
    <AuthFrame
      title={t.newTitle}
      subtitle={t.newSubtitle}
      photoSrc="/kottu.jpg"
      photoAlt={t.photoAlt}
      backHref="/login"
      backLabel={t.back}
    >
      <NewPasswordForm />
    </AuthFrame>
  );
}
