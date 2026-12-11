import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { VitePWA } from "vite-plugin-pwa";
// https://vitejs.dev/config/
export default defineConfig({
    plugins: [
        react(),
        VitePWA({
            registerType: "autoUpdate",
            includeAssets: ["pixe-icon.png", "pixe-appicon.png"],
            manifest: {
                name: "PIXE",
                short_name: "PIXE",
                description: "A pixel companion that's born in conversation and grows with you.",
                theme_color: "#080b12",
                background_color: "#080b12",
                display: "standalone",
                orientation: "portrait",
                start_url: "/",
                icons: [
                    { src: "pixe-icon.png", sizes: "192x192", type: "image/png" },
                    { src: "pixe-appicon.png", sizes: "512x512", type: "image/png" },
                    {
                        src: "pixe-appicon.png",
                        sizes: "512x512",
                        type: "image/png",
                        purpose: "maskable",
                    },
                ],
            },
            workbox: {
                // Offline shell: cache the built assets; never cache API calls.
                navigateFallbackDenylist: [/^\/api/],
                globPatterns: ["**/*.{js,css,html,svg,png,woff2}"],
            },
        }),
    ],
    server: {
        port: 5173,
        proxy: {
            // Dev convenience: the frontend can call /api and hit the backend.
            "/api": {
                target: "http://localhost:8787",
                changeOrigin: true,
            },
        },
    },
});
