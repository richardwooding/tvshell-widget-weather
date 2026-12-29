import { defineConfig } from "vite";

// Bundle the widget (and the tiny SDK) into one ES module: dist/index.js.
export default defineConfig({
  build: {
    outDir: "dist",
    emptyOutDir: true,
    lib: { entry: "src/index.ts", formats: ["es"], fileName: () => "index.js" },
  },
});
