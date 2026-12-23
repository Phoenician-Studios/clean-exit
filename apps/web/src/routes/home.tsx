import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { fetchHealth } from "../api";
import { buttonClass } from "../ui";

export function Home() {
  const health = useQuery({ queryKey: ["health"], queryFn: fetchHealth });

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold">Clean Exit</h1>
      <p className="text-lg text-ink-muted">Move out on time. Get your deposit back.</p>
      <div className="flex flex-wrap gap-3">
        <Link to="/plan" className={buttonClass()}>
          Open your plan
        </Link>
        <Link to="/lease" className={buttonClass("secondary")}>
          Answer the lease questions
        </Link>
      </div>
      <p className="text-sm text-ink-muted">
        API:{" "}
        {health.isPending
          ? "checking..."
          : health.isError
            ? "unreachable"
            : `${health.data.status} (${health.data.version})`}
      </p>
    </main>
  );
}
