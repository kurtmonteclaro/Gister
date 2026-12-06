import { cva } from "class-variance-authority";

export const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 rounded-lg text-sm font-medium transition-colors",
  {
    variants: {
      variant: {
        default:
          "bg-primary px-4 py-2.5 text-primary-foreground hover:bg-primary/90",
        outline:
          "border border-border bg-card px-3 py-1.5 text-foreground hover:bg-muted",
      },
    },
    defaultVariants: { variant: "default" },
  },
);
