// The separate Worker is an alias. Accounts and course content live on Pages.
export default {
  fetch(request) {
    const url = new URL(request.url);
    if (url.hostname === "codnivo.in")
      return new Response("Check the Worker route for codnivo.in.", {
        status: 508,
      });
    if (
      !["GET", "HEAD"].includes(request.method) ||
      url.pathname.startsWith("/api/")
    )
      return new Response("Use https://codnivo.in for API requests.", {
        status: 404,
      });
    const destination = new URL("https://codnivo.in");
    destination.pathname = url.pathname;
    destination.search = url.search;
    return Response.redirect(destination.href, 302);
  },
};
