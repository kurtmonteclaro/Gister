import { LoadingSkeleton } from "@/components/ui/states";

export default function SignInLoading() {
  return (
    <main className="sign-in-page">
      <LoadingSkeleton label="Loading sign-in" />
    </main>
  );
}
