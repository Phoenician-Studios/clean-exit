import { defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";

// Two kinds of tests:
// - unit: plain functions, *.test.ts, in Node
// - component: React screens, *.test.tsx, in jsdom with React Testing Library
export default defineConfig({
  plugins: [react()],
  test: {
    projects: [
      {
        extends: true,
        test: { name: "unit", environment: "node", include: ["src/**/*.test.ts"] },
      },
      {
        extends: true,
        test: {
          name: "component",
          environment: "jsdom",
          include: ["src/**/*.test.tsx"],
          setupFiles: ["src/test/setup.ts"],
        },
      },
    ],
  },
});
