import Link from "next/link";
import {
  Braces,
  CheckCircle2,
  FileCode2,
  GitFork,
  GitPullRequest,
  ListChecks,
  LockKeyhole,
  Shield,
  Sparkles,
} from "lucide-react";
import { DashboardPreview } from "@/components/marketing/dashboard-preview";
import { buttonVariants } from "@/components/ui/button";
import { ThemeSwitcher } from "@/components/ui/theme-switcher";
import { Brand } from "@/components/workspace/brand";

const features = [
  {
    title: "Find what needs attention",
    copy: "Review bugs, security findings, and code quality issues together, with a severity and source location for each.",
    icon: Shield,
  },
  {
    title: "Keep review context",
    copy: "Tie feedback to a repository and commit so teammates can see the same code and follow up in the right place.",
    icon: GitPullRequest,
  },
  {
    title: "Turn findings into fixes",
    copy: "Get explanations and suggested improvements that help you decide what to change before merging.",
    icon: Sparkles,
  },
];
const steps = [
  {
    title: "Connect a repository",
    copy: "Pick a GitHub repository you have access to.",
    icon: GitFork,
  },
  {
    title: "Review a commit",
    copy: "Queue analysis of a specific snapshot and track its progress.",
    icon: ListChecks,
  },
  {
    title: "Act on findings",
    copy: "Prioritize issues by severity and open the relevant source location.",
    icon: CheckCircle2,
  },
];

export default function LandingPage() {
  return (
    <div className="marketing">
      <a href="#main" className="skip-link">
        Skip to content
      </a>
      <header className="marketing-header">
        <div className="marketing-wrap marketing-nav">
          <Brand />
          <nav aria-label="Product">
            <a href="#features">Features</a>
            <a href="#workflow">Workflow</a>
            <a href="#security">Security</a>
          </nav>
          <div className="marketing-tools">
            <ThemeSwitcher />
            <Link
              href="/sign-in"
              className={buttonVariants({ variant: "outline" })}
            >
              Sign in
            </Link>
          </div>
        </div>
      </header>
      <main id="main" tabIndex={-1}>
        <section className="marketing-wrap hero" aria-labelledby="hero-title">
          <p className="hero-label">
            <span aria-hidden="true" />
            Code review workspace
          </p>
          <h1 id="hero-title">
            Ship better code with
            <br className="hero-break" /> <span>intelligent code reviews.</span>
          </h1>
          <p className="hero-description">
            Bring GitHub repositories, actionable findings, and review history
            into one focused workspace.
          </p>
          <div className="hero-actions">
            <Link href="/dashboard" className={buttonVariants()}>
              Open dashboard
            </Link>
            <Link
              href="/sign-in"
              className={buttonVariants({ variant: "outline" })}
            >
              <GitFork size={16} aria-hidden="true" />
              Sign in with GitHub
            </Link>
          </div>
          <p className="hero-note">
            Use your GitHub account to access your personal workspace.
          </p>
        </section>
        <DashboardPreview />
        <section
          className="marketing-wrap marketing-section"
          id="features"
          aria-labelledby="features-heading"
        >
          <p className="section-label">Features</p>
          <h2 id="features-heading">From code to clear next steps.</h2>
          <div className="split-grid">
            {features.map(({ title, copy, icon: Icon }) => (
              <article key={title}>
                <Icon size={23} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{copy}</p>
              </article>
            ))}
          </div>
        </section>
        <section
          className="marketing-wrap marketing-section"
          id="workflow"
          aria-labelledby="workflow-heading"
        >
          <p className="section-label">Workflow</p>
          <h2 id="workflow-heading">How Gister works</h2>
          <p className="section-summary">
            The planned review flow follows the commit from connection to
            feedback.
          </p>
          <ol className="split-grid workflow-grid">
            {steps.map(({ title, copy, icon: Icon }) => (
              <li key={title}>
                <Icon size={21} aria-hidden="true" />
                <h3>{title}</h3>
                <p>{copy}</p>
              </li>
            ))}
          </ol>
        </section>
        <section
          className="marketing-wrap marketing-section"
          id="security"
          aria-labelledby="security-heading"
        >
          <p className="section-label">Technology &amp; security</p>
          <h2 id="security-heading">Designed around source code as data.</h2>
          <div className="split-grid security-grid">
            <article>
              <LockKeyhole size={23} aria-hidden="true" />
              <h3>Workspace isolation</h3>
              <p>
                The PostgreSQL schema uses owner-scoped access policies.
                Integration credentials stay on the server.
              </p>
            </article>
            <article>
              <FileCode2 size={23} aria-hidden="true" />
              <h3>Static analysis</h3>
              <p>
                Planned Semgrep and Gitleaks checks will inspect source files
                without executing repository code.
              </p>
            </article>
            <article>
              <Braces size={23} aria-hidden="true" />
              <h3>Structured AI review</h3>
              <p>
                Planned Gemini review will use bounded, redacted inputs and
                validate structured findings before display.
              </p>
            </article>
          </div>
        </section>
        <section
          className="marketing-wrap marketing-cta"
          aria-labelledby="cta-heading"
        >
          <div>
            <h2 id="cta-heading">Take a look around Gister.</h2>
            <p>Explore the workspace and see how a review is organized.</p>
          </div>
          <Link href="/dashboard" className={buttonVariants()}>
            Open workspace
          </Link>
        </section>
      </main>
      <footer className="marketing-footer">
        <div className="marketing-wrap footer-inner">
          <Brand />
          <nav aria-label="Footer">
            <Link href="/guide">Workspace guide</Link>
            <Link href="/sign-in">GitHub sign-in</Link>
          </nav>
        </div>
      </footer>
    </div>
  );
}
