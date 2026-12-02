/**
 * The Directus on/off switch for Ask SO-TIER (`portal_globals.ask_ai_enabled`).
 *
 * Read straight from Directus as the Portal Server account (the public role cannot read `portal_globals`), outside the
 * page cache, so turning it off takes effect within SWITCH_TTL without a deploy. Anything other than an explicit `true`
 * counts as off: no server token, a Directus that is down, or a field that cannot be read switches the answers off and
 * leaves ordinary search running.
 */
const SWITCH_TTL = 30 * 1000

let held: { at: number; on: boolean } | null = null
let inflight: Promise<boolean> | null = null

export async function askSwitchOn(): Promise<boolean> {
  if (held && Date.now() - held.at < SWITCH_TTL) return held.on
  inflight ??= readAskSwitch()
    .catch(() => false)
    .then((on) => {
      held = { at: Date.now(), on }
      return on
    })
    .finally(() => {
      inflight = null
    })
  return await inflight
}
