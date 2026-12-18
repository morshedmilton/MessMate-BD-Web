import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { QueryClientProvider } from "@tanstack/react-query";
import { RouterProvider } from "react-router-dom";

// Only the Latin variable faces, no italics (contract §3.2, §8): three index.css files, ~104 KB woff2 total.
import "@fontsource-variable/fraunces/index.css";
import "@fontsource-variable/public-sans/index.css";
import "@fontsource-variable/jetbrains-mono/index.css";
import "./index.css";

import { queryClient } from "./api/queryClient";
import { ToastHost } from "./components/ToastHost";
import { router } from "./router";
import { ThemeProvider } from "./theme/ThemeProvider";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <RouterProvider router={router} />
        <ToastHost />
      </ThemeProvider>
    </QueryClientProvider>
  </StrictMode>,
);
