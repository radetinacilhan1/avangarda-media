export type Box = { left: number; top: number; right: number; bottom: number };
export type Space = { width: number; height: number; blocked: Box[] };

export function box(x: number, y: number, w: number, h: number): Box {
  return {left: x - w/2, top: y - h/2, right: x + w/2, bottom: y + h/2};
}

export function intersects(a: Box, b: Box, gap = 8) {
  return a.left < b.right + gap && a.right > b.left - gap &&
    a.top < b.bottom + gap && a.bottom > b.top - gap;
}

export function fits(space: Space, rect: Box) {
  return rect.left >= 0 && rect.top >= 0 && rect.right <= space.width && rect.bottom <= space.height &&
    !space.blocked.some(zone => intersects(rect, zone));
}

// Each maximal empty rectangle starts and ends at an obstacle or a viewport edge.
// Search the gaps in each vertical strip only on selection or a layout change.
export function focusArea({width, height, blocked}: Space) {
  const edges = new Set([0, width]);
  for (const {left, right} of blocked) {
    if (left > 0 && left < width) edges.add(left);
    if (right > 0 && right < width) edges.add(right);
  }
  let best = { x: width/2, y: height/2, w: width, h: height };
  let score = 0;
  const sorted = [...blocked].sort((a,b) => a.top - b.top);
  for (const left of edges) for (const right of edges) {
    if (right - left < 76) continue;
    let top = 0;
    const consider = (bottom: number) => {
      const w = right - left, h = Math.min(height, bottom) - top;
      const value = w * h * Math.min(1, Math.min(w,h) / 180);
      if (h >= 76 && value > score) {
        best = {x: (left + right) / 2, y: top + h/2, w, h};
        score = value;
      }
    };
    for (const zone of sorted) {
      if (zone.left >= right || zone.right <= left) continue;
      consider(zone.top);
      top = Math.max(top, zone.bottom);
    }
    consider(height);
  }
  return best;
}
