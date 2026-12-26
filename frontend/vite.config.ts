import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

// En développement, Vite renvoie /api et /media vers Django : pas de souci de CORS.
// - sur ta machine (npm run dev)   : http://localhost:8000
// - dans Docker                    : VITE_PROXY_API=http://backend:8000 (docker-compose)
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, ".", "");
  const cible = env.VITE_PROXY_API || "http://localhost:8000";

  return {
    plugins: [react(), tailwindcss()],
    server: {
      host: true,
      port: 5173,
      proxy: {
        "/api": { target: cible, changeOrigin: true },
        "/media": { target: cible, changeOrigin: true },
      },
    },
  };
});
