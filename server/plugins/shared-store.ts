import upstashDriver from 'unstorage/drivers/upstash'

// The shared ST8 store (Upstash Redis, the `st8` database on Vercel's Marketplace integration, KV_REST_API_URL /
// KV_REST_API_TOKEN): st8-auth's mountSharedStore moves the layer's rate limits (`portal:<env>:auth-rate-limit`, which
// /manage's limits use too) off per-instance memory, counted atomically. Mounted at runtime, so the token never reaches
// the build. On by default on Vercel, memory locally; ST8_SHARED_STORE=1 / =0 forces it either way.
//
// Nitro's own `cache` mount stays in memory on purpose (the layer's README, "The shared store").
export default defineNitroPlugin(() => {
  mountSharedStore({ driver: upstashDriver })
})
