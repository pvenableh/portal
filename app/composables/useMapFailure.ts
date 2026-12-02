/**
 * useMapFailure: notice when a Mapbox map can't draw, so the page can drop it instead of leaving an empty box.
 *
 * A map fails in three ways: the browser has no WebGL 2 (checked before mounting), `new Map()` throws "Failed to
 * initialize WebGL" (caught from the child <MapboxMap> with onErrorCaptured), or the GPU crashes after the map is up
 * and the context is lost for good (seen on an older AMD Mac in Chrome, where Mapbox's shaders crash the driver). Wire
 * the last one to <MapboxMap @webglcontextlost @webglcontextrestored>.
 *
 *   const { failed, onContextLost, onContextRestored } = useMapFailure(() => emit('unavailable'))
 *
 * Call it in a client-only component's setup.
 */
export function useMapFailure(onFail?: () => void) {
  const failed = ref(false)
  let losses = 0
  let timer: ReturnType<typeof setTimeout> | undefined

  function fail() {
    clearTimeout(timer)
    if (failed.value) return
    failed.value = true
    onFail?.()
  }

  onBeforeMount(() => {
    if (!webgl2Available()) fail()
  })

  onErrorCaptured((error) => {
    if (/webgl/i.test(error instanceof Error ? error.message : String(error))) {
      fail()
      return false
    }
  })

  // The browser may hand the context back after a GPU reset. Give it a moment; a second loss means it keeps crashing.
  function onContextLost() {
    losses += 1
    if (losses > 1) return fail()
    clearTimeout(timer)
    timer = setTimeout(fail, 3000)
  }
  function onContextRestored() {
    clearTimeout(timer)
  }
  onBeforeUnmount(() => clearTimeout(timer))

  return { failed: readonly(failed), onContextLost, onContextRestored }
}

/** Mapbox GL 3 needs WebGL 2. The test context is released at once so it doesn't count against the browser's limit. */
function webgl2Available() {
  try {
    const gl = document.createElement('canvas').getContext('webgl2')
    if (!gl) return false
    gl.getExtension('WEBGL_lose_context')?.loseContext()
    return true
  } catch {
    return false
  }
}
