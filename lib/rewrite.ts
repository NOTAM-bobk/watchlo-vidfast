import { VIDFAST_DOMAINS } from "./vidfast";

function escapeRe(s: string): string {
  return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const DOMAIN_ALT = VIDFAST_DOMAINS.map(escapeRe).join("|");

const ORIGIN_RE = new RegExp(
  "https?:\\/\\/(?:www\\.)?(?:" + DOMAIN_ALT + ")(?::\\d+)?(\\/[^\\s\"'`<>()\\\\]*)",
  "gi"
);

const PROTO_RE = new RegExp(
  "(^|[\\s\"'(=])//(?:www\\.)?(?:" + DOMAIN_ALT + ")(?:\\d+)?(\\/[^\\s\"'`<>()\\\\]*)",
  "gi"
);

const HTML_ATTR_RE =
  /(\b(?:src|href|action|poster|data-src|data-href|data-video|data-file)\s*=\s*["'])(\/(?!\/|vf\/)[^"']*)(["'])/gi;

const CSS_URL_RE = /url\(\s*(["']?)(\/(?!\/|vf\/)[^"')]+)\1\s*\)/gi;

function withDomain(path: string, domain: string): string {
  const clean = path.startsWith("/") ? path : `/${path}`;
  if (clean.startsWith("/vf/")) return clean;
  const qi = clean.indexOf("?");
  if (qi === -1) return `/vf${clean}?d=${domain}`;
  return `/vf${clean.slice(0, qi)}?${clean.slice(qi + 1)}&d=${domain}`;
}

function shimScript(domain: string): string {
  return `<script>(function(){var D=${JSON.stringify(domain)};function fix(u){try{if(typeof u!=="string"||!u)return u;if(u.charAt(0)==="/"&&u.charAt(1)!=="/"&&u.slice(0,4)!=="/vf/"){return "/vf"+u+(u.indexOf("?")>-1?"&":"?")+"d="+D}var m=u.match(/^https?:\\/\\/(?:www\\.)?(?:${DOMAIN_ALT})(\\/.*)$/i);if(m){var p=m[1];return "/vf"+p+(p.indexOf("?")>-1?"&":"?")+"d="+D}}catch(e){}return u}var f=window.fetch;if(f){window.fetch=function(i,o){try{if(typeof i==="string")i=fix(i);else if(i&&i.url)i=new Request(fix(i.url),i)}catch(e){}return f.call(this,i,o)}}var X=window.XMLHttpRequest;if(X&&X.prototype){var op=X.prototype.open;X.prototype.open=function(){var a=Array.prototype.slice.call(arguments);a[1]=fix(a[1]);return op.apply(this,a)}}document.addEventListener("click",function(e){var a=e.target&&e.target.closest?e.target.closest("a[href]"):null;if(!a)return;try{var h=a.getAttribute("href");if(h&&h.charAt(0)==="/"&&h.charAt(1)!=="/"&&h.slice(0,4)!=="/vf/")a.setAttribute("href",fix(h))}catch(err){}},true);})();</script>`;
}

/**
 * Rewrite an upstream VidFast response so that it loads through our /vf proxy.
 * - absolute and protocol-relative VidFast URLs -> /vf/...?d=<domain>
 * - root-relative HTML attributes and CSS url() -> /vf/...
 * - HTML gets a small runtime shim that rewrites fetch/XHR/anchor URLs
 */
export function rewriteText(
  text: string,
  domain: string,
  kind: "html" | "css" | "js" | "json" | "other"
): string {
  let out = text.replace(ORIGIN_RE, (_m, p1: string) => {
    return withDomain(p1 && p1.length > 0 ? p1 : "/", domain);
  });

  out = out.replace(PROTO_RE, (_m, pre: string, p1: string) => {
    return pre + withDomain(p1 && p1.length > 0 ? p1 : "/", domain);
  });

  if (kind === "html") {
    out = out.replace(HTML_ATTR_RE, (_m, pre: string, p: string, post: string) => {
      return `${pre}${withDomain(p, domain)}${post}`;
    });
    const shim = shimScript(domain);
    if (/<head[^>]*>/i.test(out)) {
      out = out.replace(/<head[^>]*>/i, (m) => m + shim);
    } else if (/<html[^>]*>/i.test(out)) {
      out = out.replace(/<html[^>]*>/i, (m) => m + shim);
    } else {
      out = shim + out;
    }
  }

  if (kind === "css") {
    out = out.replace(CSS_URL_RE, (_m, quote: string, p: string) => {
      return `url(${quote}${withDomain(p, domain)}${quote})`;
    });
  }

  return out;
}

export function kindForContentType(ct: string): "html" | "css" | "js" | "json" | "other" {
  const t = ct.toLowerCase();
  if (t.includes("text/html") || t.includes("application/xhtml")) return "html";
  if (t.includes("text/css")) return "css";
  if (t.includes("javascript") || t.includes("ecmascript")) return "js";
  if (t.includes("application/json") || t.includes("+json")) return "json";
  return "other";
}

export function isTextContentType(ct: string): boolean {
  const t = ct.toLowerCase();
  return (
    t.startsWith("text/") ||
    t.includes("javascript") ||
    t.includes("ecmascript") ||
    t.includes("json") ||
    t.includes("xml") ||
    t.includes("mpegurl")
  );
}

export function blockedPageHtml(path: string, tried: string[], reason: string): string {
  const links = tried
    .map(
      (d) =>
        `<a href="https://${d}${path.startsWith("/") ? path : "/" + path}" target="_blank" rel="noopener noreferrer">${d}</a>`
    )
    .join(" ");
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Proxy blocked</title>
<style>
  :root{color-scheme:dark}
  body{margin:0;min-height:100vh;display:grid;place-items:center;background:#0c0e11;color:#f4efe4;font:15px/1.6 ui-sans-serif,system-ui,-apple-system,"Segoe UI",sans-serif}
  main{max-width:560px;padding:40px 28px}
  h1{font:600 28px/1.2 Georgia,"Times New Roman",serif;margin:0 0 12px;color:#f2a93b}
  p{margin:0 0 12px;color:#b9c0cb}
  a{color:#f4efe4}
  code{background:#171b21;padding:2px 6px;border-radius:4px;color:#f4efe4}
  .links{display:flex;flex-wrap:wrap;gap:10px;margin:18px 0}
  .links a{border:1px solid #2a3039;padding:8px 12px;border-radius:8px;text-decoration:none}
  .links a:hover{border-color:#f2a93b}
  small{color:#7f8794;display:block;margin-top:16px}
</style></head>
<body><main>
  <h1>The proxy could not reach VidFast</h1>
  <p>VidFast refused the request from this server. It blocks data-center IPs with a Cloudflare check, so a server proxy often gets a 403 even when the site works in your browser.</p>
  <p>You can open this title directly on a mirror:</p>
  <div class="links">${links}</div>
  <p>Or try a different mirror from the player toolbar.</p>
  <small>${escapeHtml(reason)}</small>
</main></body></html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
