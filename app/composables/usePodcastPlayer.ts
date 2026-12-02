import type { PodcastEpisode } from '#shared/podcast'

/**
 * The podcast player's shared state. The one <audio> element lives in `PodcastAudioHost`, which the Rebuilding So-Tier
 * section's layout page mounts, so playback carries on while the visitor moves between the section's pages (list,
 * episodes, story) and stops when they leave it. Everything that plays or shows progress reads and drives this.
 *
 * Position is remembered per episode in localStorage (`portal:podcast:<id>`), so a visitor who comes back resumes.
 * Storage can be missing (private windows), so every access is wrapped.
 */
const SPEEDS = [0.75, 1, 1.25, 1.5, 2]
const key = (id: string) => `portal:podcast:${id}`

let element: HTMLAudioElement | null = null
let pendingSeek: number | null = null
let lastSaved = 0

export function savedPosition(id: string): number {
  try {
    const value = Number(localStorage.getItem(key(id)))
    return Number.isFinite(value) && value > 5 ? value : 0
  } catch {
    return 0
  }
}

function save(id: string, seconds: number, finished = false) {
  try {
    if (finished || seconds < 5) localStorage.removeItem(key(id))
    else localStorage.setItem(key(id), String(Math.floor(seconds)))
  } catch {
    /* storage unavailable: resuming is a convenience only */
  }
}

export function usePodcastPlayer() {
  const current = useState<PodcastEpisode | null>('podcast:current', () => null)
  const playing = useState('podcast:playing', () => false)
  const time = useState('podcast:time', () => 0)
  const duration = useState('podcast:duration', () => 0)
  const rate = useState('podcast:rate', () => 1)
  const failed = useState('podcast:failed', () => false)

  /** Called by the host with the element once it is mounted (and with null when it goes). */
  function attach(el: HTMLAudioElement | null) {
    element = el
    if (!el) {
      playing.value = false
      current.value = null
      time.value = 0
      duration.value = 0
    }
  }

  function onMetadata() {
    if (!element) return
    duration.value = Number.isFinite(element.duration) ? element.duration : 0
    if (pendingSeek !== null) {
      element.currentTime = Math.min(pendingSeek, element.duration || pendingSeek)
      pendingSeek = null
    }
    element.playbackRate = rate.value
  }

  function onTime() {
    if (!element || !current.value) return
    time.value = element.currentTime
    if (Math.abs(element.currentTime - lastSaved) >= 5) {
      lastSaved = element.currentTime
      save(current.value.id, element.currentTime)
    }
  }

  function onPlayState(isPlaying: boolean) {
    playing.value = isPlaying
    if (!isPlaying && element && current.value) save(current.value.id, element.currentTime)
  }

  function onEnded() {
    playing.value = false
    if (current.value) save(current.value.id, 0, true)
    time.value = 0
  }

  async function play(episode: PodcastEpisode) {
    if (!element || !episode.audioUrl) return
    failed.value = false
    if (current.value?.id !== episode.id) {
      if (current.value) save(current.value.id, element.currentTime)
      current.value = episode
      time.value = savedPosition(episode.id)
      duration.value = episode.durationSeconds ?? 0
      pendingSeek = time.value || null
      lastSaved = time.value
      element.src = episode.audioUrl
      element.load()
    }
    try {
      await element.play()
      setMediaSession(episode)
    } catch {
      // Autoplay refused or the file failed: the element's error event sets `failed`; a refusal just stays paused.
    }
  }

  function toggle(episode?: PodcastEpisode) {
    if (!element) return
    if (episode && current.value?.id !== episode.id) return void play(episode)
    if (element.paused) void element.play().catch(() => {})
    else element.pause()
  }

  function seek(seconds: number) {
    if (!element) return
    const max = Number.isFinite(element.duration) ? element.duration : duration.value
    element.currentTime = Math.max(0, Math.min(seconds, max || seconds))
    time.value = element.currentTime
  }
  const skip = (delta: number) => element && seek(element.currentTime + delta)

  function setRate(value: number) {
    rate.value = value
    if (element) element.playbackRate = value
  }
  function nextRate() {
    const i = SPEEDS.indexOf(rate.value)
    setRate(SPEEDS[(i + 1) % SPEEDS.length]!)
  }

  function setMediaSession(episode: PodcastEpisode) {
    if (!('mediaSession' in navigator)) return
    navigator.mediaSession.metadata = new MediaMetadata({
      title: episode.title,
      artist: episode.show?.title ?? 'Rebuilding So-Tier',
      album: 'SO-TIER',
      artwork: episode.imageUrl ? [{ src: episode.imageUrl }] : [],
    })
    navigator.mediaSession.setActionHandler('play', () => toggle())
    navigator.mediaSession.setActionHandler('pause', () => toggle())
    navigator.mediaSession.setActionHandler('seekbackward', () => skip(-15))
    navigator.mediaSession.setActionHandler('seekforward', () => skip(30))
  }

  return {
    current,
    playing,
    time,
    duration,
    rate,
    failed,
    speeds: SPEEDS,
    attach,
    onMetadata,
    onTime,
    onPlayState,
    onEnded,
    play,
    toggle,
    seek,
    skip,
    setRate,
    nextRate,
  }
}
