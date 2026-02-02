import { defineConfig } from "@docz/core";

export default defineConfig({
  title: "DocZ",
  description: "Local-first documentation with TypeScript-first plugins.",
  docsDir: "docs",
  theme: "@docz/theme",
  plugins: ["./fixtures/plugins/demo.ts"],
});
