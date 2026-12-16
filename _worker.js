/**
 * QULUP Cloudflare Pages Advanced Mode passthrough.
 * NOEMA and Netlify hosting integrations are no longer used.
 * Keep the legacy local-file OAuth fallback pointed at the canonical domain
 * until the large legacy HTML bundle can be rewritten directly.
 */
export default {
  async fetch(request, env) {
    const response = await env.ASSETS.fetch(request);
    if (
      request.method !== "GET" ||
      !response.headers.get("content-type")?.toLowerCase().includes("text/html")
    ) return response;

    const html = await response.text();
    const canonicalized = html.replaceAll(
      "https://qulani.netlify.app",
      "https://qulups.ge"
    );
    if (canonicalized === html) return response;

    const headers = new Headers(response.headers);
    headers.delete("content-length");
    headers.delete("content-encoding");
    headers.delete("etag");
    headers.delete("content-md5");

    return new Response(canonicalized, {
      status: response.status,
      statusText: response.statusText,
      headers
    });
  }
};
