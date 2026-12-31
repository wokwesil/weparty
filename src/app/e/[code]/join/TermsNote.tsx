import Link from "next/link";

export function TermsNote({ action = "joining" }: { action?: string }) {
  return (
    <p className="mt-2 text-center text-xs text-muted">
      By {action} you agree to the{" "}
      <Link href="/terms" className="underline underline-offset-2 hover:text-white">Terms</Link> and{" "}
      <Link href="/privacy" className="underline underline-offset-2 hover:text-white">Privacy policy</Link>.
    </p>
  );
}
