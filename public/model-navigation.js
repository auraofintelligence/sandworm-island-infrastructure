// A slow model import must not expose a default yard or station before the
// selected study has set its links. Keep their space and leave Home available.
(() => {
  const pending = document.createElement('style')
  pending.textContent = `
    header a:is([href^="mallon-yard.html"],[href^="tbm-control.html"],
      [href^="tbm-section.html"],[href^="cutterheads.html"],
      [href^="tunnel-studio.html"],[href^="gumpi-stations.html"]),
    a.loop-map, a#editLoop, a#ownStation, a#podStudy, a#toMap, a#editMap, a#stageMap {
      visibility: hidden;
    }`
  document.head.append(pending)
  // The model modules run before DOMContentLoaded. Release static fallbacks
  // too, including on a device that cannot start a 3D renderer.
  document.addEventListener('DOMContentLoaded', () => pending.remove(), {once:true})
})()
