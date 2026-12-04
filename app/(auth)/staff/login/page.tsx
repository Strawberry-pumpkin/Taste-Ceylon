import { AuthFrame } from "@/components/auth/AuthFrame";
import { StaffLoginForm } from "@/components/auth/StaffLoginForm";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export default function StaffSignInPage() {
  return (
    <AuthFrame
      badge="Staff only"
      title="Staff sign-in"
      subtitle="For Rasa moderators, support, and admins. Use your @rasa.com or @rasa.example work email."
      photoSrc="/fishambul.jpg"
      photoAlt="Sri Lankan sour fish ambul thiyal in a clay pot"
      photoCaption="Rasa operations console · Staff access only."
      backHref="/"
      backLabel="Back to Rasa"
    >
      <StaffLoginForm supabaseReady={isSupabaseConfigured()} />
    </AuthFrame>
  );
}
