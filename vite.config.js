export default {
  // The shared Pi materials must use the same Three.js instance as the workbench.
  resolve: { dedupe: ["three"] },
  worker: { format: "es" },
  build: {
    rollupOptions: {
      input: { index: "index.html", admin: "admin.html" },
      output: {
        manualChunks(id) {
          if (/\/node_modules\/(react|react-dom|scheduler)\//.test(id))
            return "react";
        },
      },
    },
  },
};
