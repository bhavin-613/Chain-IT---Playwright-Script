import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { readFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

function retargetDevSdkPlugin(rewrites) {
  return {
    name: "retarget-dev-sdk",
    setup(build) {
      // Matches hosted-ui, hosted-ui-dev, and hosted-ui-stage bundles.
      build.onLoad({ filter: /hosted-ui(-dev|-stage)?[\\/]dist[\\/].*\.js$/ }, async (args) => {
        let contents = await readFile(args.path, "utf8");
        for (const [from, to] of rewrites) contents = contents.split(from).join(to);
        return { contents, loader: "js" };
      });
    },
  };
}

// Sandbox uses the develop SDK build too, retargeted at the sandbox API host from the ChainIT docs.
const SANDBOX_SDK_HOST_REWRITES = [
  ["https://develop-api.chainit.online", "https://develop-sandbox-api.chainit.online"],
];

export default defineConfig(({ mode }) => {
  const isStaging = mode === "staging";
  const isSandbox = mode === "sandbox";
  const isProduction = mode === "production";
  const hostedUiAdapter = isProduction
    ? "./src/hostedUi.production.js"
    : isSandbox
      ? "./src/hostedUi.sandbox.js"
      : isStaging
        ? "./src/hostedUi.staging.js"
        : "./src/hostedUi.development.js";
  const sdkHostRewrites = isSandbox ? SANDBOX_SDK_HOST_REWRITES : null;

  return {
    plugins: [react()],
    resolve: {
      alias: {
        "@chainit-active/hosted-ui": fileURLToPath(new URL(hostedUiAdapter, import.meta.url)),
      },
      dedupe: ["react", "react-dom", "@tanstack/react-query", "react-dnd", "react-dnd-html5-backend", "react-pdf"],
    },
    optimizeDeps: {
      esbuildOptions: {
        plugins: sdkHostRewrites ? [retargetDevSdkPlugin(sdkHostRewrites)] : [],
      },
    },
    server: {
      port: 5175,
      strictPort: true,
      proxy: {
        "/api": "http://127.0.0.1:8788",
        "/users": "http://127.0.0.1:8788",
        "/dev-portal": "http://127.0.0.1:8788",
        "/oauth": "http://127.0.0.1:8788",
      },
    },
  };
});
