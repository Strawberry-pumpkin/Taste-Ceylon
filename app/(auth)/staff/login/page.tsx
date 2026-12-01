import { AuthFrame } from "@/components/auth/AuthFrame";
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function StaffSignInPage() {
  return (
    <AuthFrame
      badge="Staff only"
      title="Staff sign-in"
      subtitle="Moderator, support, and admin access requires a @rasa.example email and two-step authenticator check."
      photoSrc="/fishambul.jpg"
      photoAlt="Sri Lankan sour fish ambul thiyal in a clay pot"
      photoCaption="Rasa operations console · Two-factor verified access only."
      backHref="/"
      backLabel="Back to Rasa"
    >
      <StaffLoginForm supabaseReady={isSupabaseConfigured()} />
    </AuthFrame>
  );
}
