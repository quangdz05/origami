// Orthographic rigid folds. Each layer is a convex polygon, bottom layer first.
(() => {
  'use strict';
  const EPS = 1e-9;

  function crease(a, b) {
    const dx = a[0] - b[0], dy = a[1] - b[1];
    const span = Math.hypot(dx, dy);
    if (!(span > EPS) || !Number.isFinite(span)) return null;
    const nx = dx / span, ny = dy / span;
    const mx = b[0] + dx / 2, my = b[1] + dy / 2;
    return {
      distance: ([x, y]) => (x - mx) * nx + (y - my) * ny,
      shift: ([x, y], d) => [x + nx * d, y + ny * d]
    };
  }

  function reflect(point, a, b) {
    const axis = crease(a, b);
    return axis ? axis.shift(point, -2 * axis.distance(point)) : point.slice();
  }

  // Compute each crossing only once so both faces have identical crease edges.
  function split(poly, axis) {
    const fixed = [], flap = [];
    const ds = poly.map(p => {
      const d = axis.distance(p);
      return Math.abs(d) < EPS ? 0 : d;
    });
    for (let i = 0; i < poly.length; i++) {
      const j = (i + 1) % poly.length;
      const p = poly[i], q = poly[j];
      if (ds[i] <= 0) fixed.push(p);
      if (ds[i] >= 0) flap.push(p);
      if (ds[i] * ds[j] < 0) {
        const k = ds[i] / (ds[i] - ds[j]);
        const cross = [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
        fixed.push(cross);
        flap.push(cross);
      }
    }
    return [fixed, flap];
  }

  function valid(poly) {
    if (poly.length < 3) return false;
    const [x, y] = poly[0];
    let area = 0;
    for (let i = 2; i < poly.length; i++) {
      const [ax, ay] = poly[i - 1], [bx, by] = poly[i];
      area += (ax - x) * (by - y) - (ay - y) * (bx - x);
    }
    return Number.isFinite(area) && Math.abs(area) > EPS;
  }

  function fold(layers, a, b, t = 1, selected = -1) {
    t = Number.isFinite(t) ? Math.max(0, Math.min(1, t)) : 0;
    const axis = t > 0 && crease(a, b);
    const cosine = Math.cos(Math.PI * t);
    const lift = t === 1 ? 0 : Math.sin(Math.PI * t);
    const turned = t > 0.5;
    const base = [], moving = [];
    for (const [index,poly] of layers.entries()) {
      if (!valid(poly)) continue;
      if (selected !== -1 && index !== selected) {
        base.push(Object.assign(poly.slice(), {back:!!poly.back, moving:false, lift:0, untouched:true}));
        continue;
      }
      const [fixed, flap] = axis ? split(poly, axis) : [poly, []];
      const back = !!poly.back;
      if (valid(fixed)) {
        base.push(Object.assign(fixed.slice(), { back, moving: false, lift: 0 }));
      }
      // At 90 degrees the rotating face projects to a line.
      if (t === 0.5 || !valid(flap)) continue;
      const face = flap.map(p => axis.shift(p, (cosine - 1) * axis.distance(p)));
      if (valid(face)) {
        moving.push(Object.assign(face, { back: back !== turned, moving: true, lift }));
      }
    }
    if (selected !== -1) {
      if (base.every(p=>p.untouched)) return [];
      base.splice(selected+1,0,...moving);
      return base;
    }
    return base.concat(turned ? moving.reverse() : moving);
  }

  function bounds(layers) {
    let left = Infinity, top = Infinity, right = -Infinity, bottom = -Infinity;
    for (const poly of layers) {
      for (const [x, y] of poly) {
        left = Math.min(left, x);
        top = Math.min(top, y);
        right = Math.max(right, x);
        bottom = Math.max(bottom, y);
      }
    }
    return left === Infinity ? [0, 0, 0, 0] : [left, top, right, bottom];
  }

  function contains(layers, [x,y]) {
    return layers.some(poly => {
      if (!valid(poly)) return false;
      let sign = 0;
      for (let i = 0; i < poly.length; i++) {
        const [ax,ay] = poly[i], [bx,by] = poly[(i+1)%poly.length];
        const cross = (bx-ax)*(y-ay) - (by-ay)*(x-ax);
        if (Math.abs(cross) <= EPS) continue;
        if (sign * cross < 0) return false;
        sign = Math.sign(cross);
      }
      return true;
    });
  }

  function nearest(layers, point) {
    if (contains(layers, point)) return point;
    const [x,y] = point;
    let best = Infinity, result = point;
    for (const poly of layers) {
      for (let i = 0; i < poly.length; i++) {
        const [ax,ay] = poly[i], [bx,by] = poly[(i+1)%poly.length];
        const dx = bx-ax, dy = by-ay, len2 = dx*dx + dy*dy;
        const t = len2 ? Math.min(1, Math.max(0, ((x-ax)*dx + (y-ay)*dy)/len2)) : 0;
        const px = ax + t*dx, py = ay + t*dy;
        const dist = (x-px)**2 + (y-py)**2;
        if (dist < best) {
          best = dist;
          result = [px,py];
        }
      }
    }
    return result;
  }

  // Each scanline stores merged horizontal spans in paper units. Keeping
  // the real row height lets masks of different sizes share a common origin.
  function mask(layers, anchored=false, ROWS=448) {
    const [l,t,r,b] = bounds(layers);
    const cx = anchored?0:(l+r)/2, cy = (t+b)/2, dy = (b-t)/ROWS;
    const rows = Array.from({ length: ROWS }, () => []);
    let area = 0;
    for (const poly of layers) {
      if (!valid(poly)) continue;
      const [,top,,bottom] = bounds([poly]);
      for (let i = Math.floor((top-t)/dy); i < ROWS; i++) {
        const y = cy + (i+0.5-ROWS/2)*dy;
        if (y >= bottom) break;
        let lo = Infinity, hi = -Infinity;
        for (let j = 0; j < poly.length; j++) {
          const a = poly[j], z = poly[(j+1)%poly.length];
          if ((a[1] > y) === (z[1] > y)) continue;
          const x = a[0]-cx + (y-a[1])*(z[0]-a[0])/(z[1]-a[1]);
          lo = Math.min(lo,x);
          hi = Math.max(hi,x);
        }
        if (hi > lo) rows[i].push([lo,hi]);
      }
    }
    for (const row of rows) {
      if (row.length > 1) row.sort((a,b) => a[0]-b[0]);
      let n = 0;
      for (const span of row) {
        if (n && span[0] <= row[n-1][1]) {
          row[n-1][1] = Math.max(row[n-1][1], span[1]);
        } else row[n++] = span;
      }
      row.length = n;
      for (const [x1,x2] of row) area += (x2-x1)*dy;
    }
    return { rows, dy, area, offset:anchored?cy:0 };
  }

  function score(a,b) {
    if (!a.area || !b.area) return 0;
    let intersection = 0, i = 0, j = 0;
    while (i < a.rows.length && j < b.rows.length) {
      const ay = a.offset+(i-a.rows.length/2)*a.dy, by = b.offset+(j-b.rows.length/2)*b.dy;
      const endA = ay+a.dy, endB = by+b.dy;
      const height = Math.min(endA,endB) - Math.max(ay,by);
      if (height > 0) {
        const u = a.rows[i], v = b.rows[j];
        let p = 0, q = 0;
        while (p < u.length && q < v.length) {
          const width = Math.min(u[p][1],v[q][1]) - Math.max(u[p][0],v[q][0]);
          if (width > 0) intersection += width*height;
          if (u[p][1] < v[q][1]) p++;
          else q++;
        }
      }
      if (endA <= endB) i++;
      if (endB <= endA) j++;
    }
    const iou = intersection / (a.area+b.area-intersection);
    return iou > 1-EPS ? 1 : iou;
  }

  window.Fold = { fold, reflect, bounds };
  window.Match = { mask, score, contains, nearest };
})();
