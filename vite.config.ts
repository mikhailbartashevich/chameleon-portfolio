import { cloudflare } from "@cloudflare/vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// Workers AI only runs on Cloudflare, so it needs `wrangler login`. Plain `npm run dev` works
// without an account: the model call fails and the page is composed in the browser.
const remoteBindings = Boolean(process.env.AI);

export default defineConfig({
  build: { assetsDir: "static" },
  plugins: [
    react({ compiler: true }),
    cloudflare({ viteEnvironment: { name: "worker" }, remoteBindings }),
  ],
});
