import { AuthFrame } from "@/components/auth/AuthFrame";
import { NewPasswordForm } from "@/components/auth/ResetForm";

export default function NewPasswordPage() {
  return (
    <AuthFrame
      title="Choose a new password"
      subtitle="Pick a strong password you don't use elsewhere."
      photoSrc="/kottu.jpg"
      photoAlt="Sri Lankan kottu roti with vegetables"
      backHref="/login"
      backLabel="Back to log in"
    >
      <NewPasswordForm />
    </AuthFrame>
  );
}
