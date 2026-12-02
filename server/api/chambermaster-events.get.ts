// The county chambers' ChamberMaster events, merged. Nothing on the site calls this today: it feeds the import into
// Directus (events.foreign_key) that a later session will own. Cached so the chambers' APIs are not hit per request.
export default defineCachedEventHandler(() => fetchChamberEvents(), { ...readCache, maxAge: 60 * 15 })
