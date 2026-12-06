import type { Metadata } from "next";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { Brand } from "@/components/workspace/brand";
import { SubmitButton } from "@/components/ui/submit-button";
import { authDestination } from "@/lib/auth-destination";
import { authConfig } from "@/server/auth/config";
import { startGitHub } from "./actions";
export const metadata: Metadata = { title: "GitHub sign-in" };

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; error?: string }>;
}) {
  const params = await searchParams;
  const next = authDestination(params.next);
  let available = true;
  try {
    authConfig();
  } catch {
    available = false;
  }
  return (
    <>
      <header className="marketing-header">
        <div className="marketing-wrap marketing-nav">
          <Brand />
          <ThemeSwitcher />
        </div>
      </header>
      <main className="sign-in-page">
        <div className="panel sign-in-panel">
          <h1>GitHub sign-in</h1>
          <p>
            Sign in with GitHub to open your personal code review workspace.
          </p>
          {(!available || params.error) && (
            <p role="alert">
              {!available || params.error === "unavailable"
                ? "Sign-in is unavailable. Check the server authentication configuration or try again later."
                : "Sign-in could not be completed. Start again to request a new sign-in link."}
            </p>
          )}
          {available && (
            <form action={startGitHub}>
              <input type="hidden" name="next" value={next} />
              <SubmitButton
                label="Continue with GitHub"
                pendingLabel="Opening GitHub…"
              />
            </form>
          )}
        </div>
      </main>
    </>
  );
}
