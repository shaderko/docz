import React from "react";
import { createPlugin } from "@docz/core";

export default createPlugin({
  name: "demo-plugin",
  components: {
    Badge: ({ children }: { children: React.ReactNode }) =>
      React.createElement("span", { className: "docz-demo-badge" }, children),
    Note: ({ children }: { children: React.ReactNode }) =>
      React.createElement("div", { className: "docz-demo-note" }, children),
  },
});
