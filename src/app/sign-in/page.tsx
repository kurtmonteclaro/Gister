import type { Metadata } from "next";
import Link from "next/link";
import { GitFork } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { Brand } from "@/components/workspace/brand";

export const metadata: Metadata = { title: "GitHub sign-in" };

export default function SignInPage() {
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
          <div className="empty-icon">
            <GitFork size={22} aria-hidden="true" />
          </div>
          <h1>GitHub sign-in</h1>
          <p>
            GitHub authentication is planned for a future release. You can
            explore the workspace as a guest today.
          </p>
          <Link href="/dashboard" className={buttonVariants()}>
            Open preview workspace
          </Link>
        </div>
      </main>
    </>
  );
}
