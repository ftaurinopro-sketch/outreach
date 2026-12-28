import { redirect } from "next/navigation";

// Signup and login are the same "continue with Google" flow — Supabase
// creates the account on first sign-in, no separate registration step.
export default function SignupPage() {
  redirect("/login");
}
