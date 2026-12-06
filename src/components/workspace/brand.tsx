import Link from "next/link";

export function Brand() {
  return (
    <Link href="/" aria-label="Gister overview" className="brand">
      <span className="brand-mark" aria-hidden="true">
        <i />
        <i />
        <i />
      </span>
      Gister
    </Link>
  );
}
