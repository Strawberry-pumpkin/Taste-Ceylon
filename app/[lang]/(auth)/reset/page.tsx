import { AuthFrame } from "@/components/auth/AuthFrame";
import { getMessages } from "@/lib/i18n/server";
import { ResetRequestForm } from "@/components/auth/ResetForm";

export default async function ResetPasswordPage() {
  const t = (await getMessages()).auth.reset;
  return (
    <AuthFrame
      title={t.title}
      subtitle={t.subtitle}
      photoSrc="/kottu.jpg"
      photoAlt={t.photoAlt}
      backHref="/login"
      backLabel={t.back}
    >
      <ResetRequestForm />
    </AuthFrame>
  );
}
