import { AuthFrame } from "@/components/auth/AuthFrame";
import { ResetRequestForm } from "@/components/auth/ResetForm";

export default function ResetPasswordPage() {
  return (
    <AuthFrame
      title="Reset password"
      subtitle="Enter the email for your Rasa account and we will send you a link to set a new password."
      photoSrc="/kottu.jpg"
      photoAlt="Sri Lankan kottu roti with vegetables"
      backHref="/login"
      backLabel="Back to log in"
    >
      <ResetRequestForm />
    </AuthFrame>
  );
}
