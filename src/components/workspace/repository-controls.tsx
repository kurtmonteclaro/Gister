"use client";
import { useRef, useState, useTransition } from "react";
import {
  importRepositories,
  changeRepository,
} from "@/app/(workspace)/repositories/actions";
import { buttonVariants } from "@/components/ui/button";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { useToast } from "@/components/ui/toast";
import type { PublicRepository } from "@/server/github/service";
import { RepositoryDetails } from "./repository-catalog";

export function ImportPicker({
  rows,
  imported,
}: {
  rows: PublicRepository[];
  imported: Record<number, string | null>;
}) {
  const [selected, setSelected] = useState<number[]>([]);
  const [error, setError] = useState("");
  const [pending, start] = useTransition();
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <>
      {rows.map((row) => (
        <article key={row.id} className="repository-row">
          <label className="repo-select">
            <input
              type="checkbox"
              aria-label={"Select " + row.owner.login + "/" + row.name}
              disabled={Object.hasOwn(imported, row.id)}
              checked={
                Object.hasOwn(imported, row.id) || selected.includes(row.id)
              }
              onChange={(e) =>
                setSelected(
                  e.target.checked
                    ? [...selected, row.id]
                    : selected.filter((id) => id !== row.id),
                )
              }
            />
            {Object.hasOwn(imported, row.id) && "Imported"}
          </label>
          <RepositoryDetails
            fullName={row.owner.login + "/" + row.name}
            description={row.description}
            language={row.language}
            branch={row.default_branch}
            stars={row.stargazers_count}
            forks={row.forks_count}
            updated={row.updated_at}
            synced={imported[row.id] ?? null}
            visibility="public"
          />
        </article>
      ))}
      {rows.length > 0 && (
        <div className="collection-toolbar">
          <button
            className={buttonVariants()}
            disabled={!selected.length}
            onClick={() => {
              setError("");
              dialog.current?.showModal();
            }}
          >
            Import selected ({selected.length})
          </button>
        </div>
      )}
      <dialog
        ref={dialog}
        className="confirmation-dialog"
        aria-labelledby="import-title"
        onCancel={(e) => {
          if (pending) e.preventDefault();
        }}
      >
        <h2 id="import-title">Import repositories</h2>
        <p>Add these repositories to your Gister workspace?</p>
        <ul>
          {rows
            .filter((r) => selected.includes(r.id))
            .map((r) => (
              <li key={r.id}>
                {r.owner.login}/{r.name}
              </li>
            ))}
        </ul>
        {error && <p role="alert">{error}</p>}
        <form
          action={(form) =>
            start(async () => {
              const result = await importRepositories(form);
              if (result?.error) setError(result.error);
            })
          }
        >
          {selected.map((id) => (
            <input key={id} type="hidden" name="repository" value={id} />
          ))}
          <button
            type="button"
            autoFocus
            disabled={pending}
            className={buttonVariants({ variant: "outline" })}
            onClick={() => dialog.current?.close()}
          >
            Cancel
          </button>
          <button disabled={pending} className={buttonVariants()}>
            {pending ? "Importing…" : "Confirm import"}
          </button>
        </form>
      </dialog>
    </>
  );
}
export function RepositoryControls({ id, name }: { id: string; name: string }) {
  const [pending, start] = useTransition();
  const [error, setError] = useState("");
  const toast = useToast();
  function run(action: "sync" | "remove") {
    const form = new FormData();
    form.set("id", id);
    form.set("action", action);
    setError("");
    start(async () => {
      const result = await changeRepository(form);
      if (result.error) setError(result.error);
      else
        toast(
          action === "sync"
            ? "Repository synchronized."
            : "Repository removed from Gister.",
        );
    });
  }
  return (
    <>
      <fieldset className="repo-actions" disabled={pending}>
        <button
          className={buttonVariants({ variant: "outline" })}
          onClick={() => run("sync")}
        >
          {pending ? "Working…" : "Sync"}
        </button>
        <ConfirmationDialog
          trigger="Remove"
          title={"Remove " + name + "?"}
          description="This deletes the Gister record and its associated review history. Your GitHub repository stays on GitHub."
          confirmLabel="Remove from Gister"
          onConfirm={() => run("remove")}
        />
      </fieldset>
      {error && <p role="alert">{error}</p>}
    </>
  );
}
