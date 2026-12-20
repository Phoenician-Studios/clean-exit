import { useQuery } from "@tanstack/react-query";
import { fetchHealth } from "../api";

export function Home() {
  const health = useQuery({ queryKey: ["health"], queryFn: fetchHealth });

  return (
    <main className="mx-auto flex min-h-screen max-w-2xl flex-col justify-center gap-4 p-6">
      <h1 className="text-3xl font-semibold">Clean Exit</h1>
      <p className="text-lg text-gray-700">Move out on time. Get your deposit back.</p>
      <p className="text-sm text-gray-500">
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
