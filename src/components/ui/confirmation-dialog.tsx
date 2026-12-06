"use client";

import { useId, useRef } from "react";
import { buttonVariants } from "./button";

export function ConfirmationDialog({
  trigger,
  title,
  description,
  confirmLabel,
  onConfirm,
}: Readonly<{
  trigger: string;
  title: string;
  description: string;
  confirmLabel: string;
  onConfirm: () => void;
}>) {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const descriptionId = useId();
  return (
    <>
      <button
        type="button"
        className={buttonVariants({ variant: "outline" })}
        onClick={() => dialog.current?.showModal()}
      >
        {trigger}
      </button>
      <dialog
        className="confirmation-dialog"
        ref={dialog}
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        onClose={(event) => {
          if (event.currentTarget.returnValue === "confirm") onConfirm();
        }}
        onCancel={(event) => {
          event.currentTarget.returnValue = "";
        }}
      >
        <h2 id={titleId}>{title}</h2>
        <p id={descriptionId}>{description}</p>
        <form method="dialog">
          <button
            type="submit"
            value="cancel"
            autoFocus
            className={buttonVariants({ variant: "outline" })}
          >
            Cancel
          </button>
          <button type="submit" value="confirm" className={buttonVariants()}>
            {confirmLabel}
          </button>
        </form>
      </dialog>
    </>
  );
}
