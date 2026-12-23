import { batchRig } from './batch.js'
export function pixelRatio(width, height, dpr, touch) {
  return Math.min(
    dpr,
    touch ? 1.32 : 1.65,
    Math.sqrt((touch ? 980000 : 2000000) / (width * height)),
  )
}
// Only merge rigid leaf details. Keep the arrow, cord, pages and
// interchangeable magazines independent of their parent transform.
export function compactGear(socket) {
  const groups = []
  socket.traverse((o) => {
    if (o.isGroup || o === socket) groups.push(o)
  })
  for (const group of groups)
    batchRig(
      [group],
      group.children.filter((c) => c.name || c.isGroup),
    )
}
