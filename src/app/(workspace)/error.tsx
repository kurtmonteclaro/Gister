"use client";

import { buttonVariants } from "@/components/ui/button";
import { ErrorState } from "@/components/ui/states";

export default function WorkspaceError({ retry }: { retry: () => void }) {
  return (
    <ErrorState
      title="This page could not load"
      action={
        <button type="button" className={buttonVariants()} onClick={retry}>
          Try again
        </button>
      }
    >
      Try loading the workspace page again.
    </ErrorState>
  );
}
