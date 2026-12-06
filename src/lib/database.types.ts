// Maintained alongside supabase/migrations. Supabase UUIDs and timestamps are strings.
export type Severity = "info" | "low" | "medium" | "high" | "critical";
type ReviewStatus = "queued" | "running" | "completed" | "failed";
type Source = "semgrep" | "gitleaks" | "gemini";
type Base = { id: string; created_at: string };
type Owner = { owner_id: string };
type FK<
  Name extends string,
  Column extends string,
  Parent extends string,
  One extends boolean = false,
> = [
  {
    foreignKeyName: Name;
    columns: [Column];
    isOneToOne: One;
    referencedRelation: Parent;
    referencedColumns: ["id"];
  },
];
type Table<Fields, Required extends keyof (Fields & Base), Relations = []> = {
  Row: Fields & Base;
  Insert: Pick<Fields & Base, Required> &
    Partial<Omit<Fields & Base, Required>>;
  Update: Partial<Fields & Base>;
  Relationships: Relations;
};
export type Database = {
  public: {
    Tables: {
      profiles: Table<
        { provider_name: string; display_name: string | null },
        "id" | "provider_name"
      >;
      github_connections: Table<
        Owner & { github_user_id: string },
        "owner_id" | "github_user_id"
      >;
      repositories: Table<
        Owner & {
          github_repository_id: number;
          full_name: string;
          description: string | null;
          language: string | null;
          default_branch: string | null;
          visibility: "public" | null;
          github_updated_at: string | null;
          stars: number | null;
          forks: number | null;
          synced_at: string | null;
        },
        "owner_id" | "github_repository_id" | "full_name"
      >;
      review_jobs: Table<
        {
          repository_id: string;
          request_key: string;
          commit_sha: string;
          status: ReviewStatus;
          started_at: string | null;
          finished_at: string | null;
        },
        "repository_id" | "request_key" | "commit_sha",
        FK<
          "review_runs_repository_id_fkey",
          "repository_id",
          "repositories",
          false
        >
      >;
      reviews: Table<
        { job_id: string },
        "job_id",
        FK<"reviews_job_id_fkey", "job_id", "review_jobs", true>
      >;
      review_findings: Table<
        {
          review_id: string;
          source: Source;
          severity: Severity;
          title: string;
          file_path: string;
          line_start: number | null;
          line_end: number | null;
        },
        "review_id" | "source" | "severity" | "title" | "file_path",
        FK<"review_findings_review_id_fkey", "review_id", "reviews", false>
      >;
      quality_scores: Table<
        { review_id: string; category: string; score: number },
        "review_id" | "category" | "score",
        FK<"quality_scores_review_id_fkey", "review_id", "reviews", false>
      >;
      security_findings: Table<
        { finding_id: string; rule_id: string },
        "finding_id" | "rule_id",
        FK<
          "security_findings_finding_id_fkey",
          "finding_id",
          "review_findings",
          true
        >
      >;
      pull_requests: Table<
        {
          repository_id: string;
          number: number;
          title: string;
          state: "open" | "closed" | "merged";
        },
        "repository_id" | "number" | "title" | "state",
        FK<
          "pull_requests_repository_id_fkey",
          "repository_id",
          "repositories",
          false
        >
      >;
      conversations: Table<Owner & { title: string }, "owner_id" | "title">;
      conversation_messages: Table<
        { conversation_id: string; role: "user" | "assistant"; body: string },
        "conversation_id" | "role" | "body",
        FK<
          "conversation_messages_conversation_id_fkey",
          "conversation_id",
          "conversations",
          false
        >
      >;
      usage_events: Table<
        Owner & { event_type: string; units: number },
        "owner_id" | "event_type" | "units"
      >;
      user_settings: Table<{ default_severity: Severity | null }, "id">;
      audit_logs: Table<{ owner_id: string | null; action: string }, "action">;
    };
    Views: Record<never, never>;
    Functions: Record<never, never>;
    Enums: {
      review_status: ReviewStatus;
      finding_severity: Severity;
      finding_source: Source;
    };
    CompositeTypes: Record<never, never>;
  };
};
