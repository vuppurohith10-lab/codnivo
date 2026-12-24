export default {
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
