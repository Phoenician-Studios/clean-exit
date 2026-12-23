import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { retryUnlessSignedOut } from "./api";
import { DesignGallery } from "./routes/design";
import { LeaseFinder } from "./routes/lease-finder";
import { LeaseScreen } from "./lease/lease-screen";
import { LetterScreen } from "./letters/letter-screen";
import { LettersScreen } from "./letters/letters-screen";
import { AddTaskScreen } from "./plan/add-task-screen";
import { PlanScreen } from "./plan/plan-screen";
import { TodayScreen } from "./today/today-screen";
import { ScreenSketches } from "./routes/sketches";
import { themeCss } from "./ui/tokens";
import "./index.css";

// Colour tokens become CSS variables before the first render. See src/ui/tokens.ts.
const themeStyle = document.createElement("style");
themeStyle.textContent = themeCss();
document.head.append(themeStyle);

const queryClient = new QueryClient({
  defaultOptions: { queries: { retry: retryUnlessSignedOut } },
});
const router = createBrowserRouter([
  { path: "/", element: <TodayScreen /> },
  // Its own page until the lease questions screen (CE-36) exists to host it.
  { path: "/lease-finder", element: <LeaseFinder /> },
  { path: "/plan", element: <PlanScreen /> },
  { path: "/plan/add", element: <AddTaskScreen /> },
  { path: "/lease", element: <LeaseScreen /> },
  { path: "/letters", element: <LettersScreen /> },
  { path: "/letters/:kind", element: <LetterScreen /> },
  { path: "/design", element: <DesignGallery /> },
  { path: "/sketches", element: <ScreenSketches /> },
]);

const root = document.getElementById("root");
if (!root) throw new Error("Missing #root element");

createRoot(root).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>
  </StrictMode>,
);
