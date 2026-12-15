import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({
  // In-memory cache keeps this example simple. Add R2/KV incremental cache for production.
});
