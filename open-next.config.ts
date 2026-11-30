// OpenNext adapter config for Cloudflare Workers.
// No incremental cache is configured: the home page is rendered per request
// from the GitHub data store, so no R2 bucket is needed.
import { defineCloudflareConfig } from "@opennextjs/cloudflare";

export default defineCloudflareConfig({});
