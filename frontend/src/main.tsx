import "./index.css";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion, MotionConfig } from "motion/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import App from "./App";

const clientRequetes = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000, // une donnée reste « fraîche » 1 minute : moins de requêtes sur la 3G
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    {/* reducedMotion="user" : respecte le réglage « réduire les animations » du téléphone */}
    <MotionConfig reducedMotion="user">
      {/* LazyMotion : le moteur d'animation se charge à part, la page s'affiche sans l'attendre */}
      <LazyMotion features={() => import("./lib/animations").then((module) => module.default)} strict>
        <QueryClientProvider client={clientRequetes}>
          <App />
        </QueryClientProvider>
      </LazyMotion>
    </MotionConfig>
  </StrictMode>,
);
