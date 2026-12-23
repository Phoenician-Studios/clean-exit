import { useQueryClient } from "@tanstack/react-query";
import { LogIn } from "lucide-react";
import { useState } from "react";
import { Button, EmptyState } from "../ui";
import { signInAsTestRenter } from "./api";

/**
 * What a screen shows when nobody is signed in. Real sign-in arrives with CE-32; until
 * then, local development can sign in as the seeded Renter.
 */
export function SignedOut({ what }: { what: string }) {
  const queryClient = useQueryClient();
  const [failed, setFailed] = useState(false);

  async function signIn() {
    try {
      await signInAsTestRenter();
      // Everything loaded while signed out is stale now.
      await queryClient.resetQueries();
    } catch {
      setFailed(true);
    }
  }

  return (
    <EmptyState
      icon={LogIn}
      title={`Sign in to see ${what}`}
      action={
        import.meta.env.DEV ? (
          <Button onClick={() => void signIn()}>Sign in as the test Renter</Button>
        ) : undefined
      }
    >
      {failed
        ? "Test sign-in didn't work. Run pnpm db:reset so the test Renter exists."
        : "It's saved to your account."}
    </EmptyState>
  );
}
