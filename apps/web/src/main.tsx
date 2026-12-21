import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Home } from "./routes/home";
import { LeaseFinder } from "./routes/lease-finder";
import "./index.css";

const queryClient = new QueryClient();
const router = createBrowserRouter([
  { path: "/", element: <Home /> },
  // Its own page until the lease questions screen (CE-36) exists to host it.
  { path: "/lease-finder", element: <LeaseFinder /> },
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
