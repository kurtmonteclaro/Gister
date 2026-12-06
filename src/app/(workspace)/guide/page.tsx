import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Workspace guide" };

export default function GuidePage() {
  return (
    <>
      <div className="page-heading">
        <h1>Workspace guide</h1>
        <p>
          Explore your workspace and see where each part of a code review will
          live.
        </p>
      </div>
      <div className="panel guide-list">
        <section>
          <h2>Repositories</h2>
          <p>
            A connection will associate a GitHub repository you can access with
            this workspace. Reviews will reference a specific commit.
          </p>
          <Link href="/repositories">View repositories</Link>
        </section>
        <section>
          <h2>Code Reviews</h2>
          <p>
            A review will track one analysis from queue to completion.
            Background workers will inspect source files as data and record
            findings against the commit.
          </p>
          <Link href="/reviews">View code reviews</Link>
        </section>
        <section>
          <h2>Security</h2>
          <p>
            Findings will describe an issue, its severity, and the affected
            file. Each finding will belong to the review that produced it.
          </p>
          <Link href="/security">View security findings</Link>
        </section>
      </div>
    </>
  );
}
