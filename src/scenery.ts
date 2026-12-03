/** Low-resolution, tileable paintings for the polar night over Smeerensburg. */
namespace WinterSky {
  type Ink = [number, number, number];
  type Point = [number, number];
  type Surface = HTMLCanvasElement;
  const period = 1280;
  const height = 342;
  const tau = Math.PI * 2;
  const wrap = (x: number) => ((x % period) + period) % period;
  const clamp = (x: number) => Math.min(1, Math.max(0, x));
  let plates: Surface[] | undefined;

  function random(seed: number): () => number {
    return () => {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
      return seed / 4294967296;
    };
  }

  function surface(paint: (c: CanvasRenderingContext2D) => void): Surface {
    const canvas = document.createElement("canvas");
    canvas.width = period;
    canvas.height = height;
    paint(canvas.getContext("2d")!);
    return canvas;
  }

  /** Scanline edges keep the silhouette on the same pixel grid as the sprites. */
  function shape(c: CanvasRenderingContext2D, ink: string, p: Point[]): void {
    const top = Math.max(0, Math.floor(Math.min(...p.map(v => v[1]))));
    const bottom = Math.min(height, Math.ceil(Math.max(...p.map(v => v[1]))));
    c.fillStyle = ink;
    for (let y = top; y < bottom; y++) {
      const hits: number[] = [];
      for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
        const a = p[i], b = p[j], py = y + 0.5;
        if ((a[1] > py) !== (b[1] > py)) {
          hits.push(a[0] + (py - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
      }
      hits.sort((a, b) => a - b);
      for (let k = 0; k + 1 < hits.length; k += 2) {
        const left = Math.round(hits[k]);
        c.fillRect(left, y, Math.round(hits[k + 1]) - left, 1);
      }
    }
  }

  function mix(a: Ink, b: Ink, t: number): Ink {
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }

  function sky(c: CanvasRenderingContext2D): void {
    const img = c.createImageData(period, height);
    const stops: [number, Ink][] = [
      [0, [15, 16, 46]], [28, [23, 24, 65]], [88, [43, 43, 91]],
      [142, [78, 67, 115]], [181, [137, 108, 143]], [204, [171, 146, 158]],
      [217, [95, 113, 146]], [263, [41, 63, 100]], [342, [24, 36, 68]]
    ];
    const gradient: Ink[] = [];
    let band = 0;
    for (let y = 0; y < height; y++) {
      while (stops[band + 1][0] < y) band++;
      const a = stops[band], b = stops[band + 1];
      gradient[y] = mix(a[1], b[1], (y - a[0]) / (b[0] - a[0]));
    }
    for (let x = 0; x < period; x++) {
      const t = tau * x / period;
      const curl = 73 + 21 * Math.sin(t * 3 - 0.36) + 11 * Math.sin(t * 5 + 1.1) + 5 * Math.sin(t * 11);
      const ruffle = Math.sin(t * 53 + Math.sin(t * 11) * 3);
      const curtain = 0.77 + 0.16 * Math.sin(t * 37 + Math.sin(t * 13) * 1.7) + 0.09 * ruffle;
      const span = 58 + 22 * Math.sin(t * 3 + 1) + 7 * Math.sin(t * 17) + ruffle * 3;
      const emphasis = 0.74 + 0.23 * Math.sin(t * 2 + 1.2) + 0.11 * Math.cos(t * 5);
      const violetEdge = 54 + 18 * Math.sin(t * 2 + 1.8) + 8 * Math.sin(t * 6 - 0.5);
      const violetGain = 0.32 + 0.28 * Math.sin(t * 3 + 2.4);
      const ink = mix([83, 245, 189], [91, 215, 233], 0.5 + 0.5 * Math.sin(t * 4 - 1.6));
      const moonDx = Math.min(Math.abs(x - 484), period - Math.abs(x - 484));
      for (let y = 0; y < height; y++) {
        const gy = gradient[y];
        const d = curl - y;
        let green = 0;
        if (d > -5 && d < span) {
          const v = d >= 0 ? (1 - d / span) : (1 + d / 5);
          green = v * v * curtain * emphasis * (d > 3 ? 0.90 : 1.00);
        }
        const vd = violetEdge - y;
        const purple = vd < -3 || vd > 36 ? 0 : Math.pow(vd < 0 ? 1 + vd / 3 : 1 - vd / 36, 2) * violetGain;
        const dx = moonDx / 54, dy = (y - 50) / 43;
        const glow = Math.max(0, 1 - dx * dx - dy * dy);
        const i = (period * y + x) * 4;
        for (let ch = 0; ch < 3; ch++) {
          const base = gy[ch] * (1 - purple) + [164, 102, 193][ch] * purple;
          img.data[i + ch] = base + (ink[ch] - base) * green + glow * glow * [24, 22, 19][ch];
        }
        img.data[i + 3] = 255;
      }
    }
    c.putImageData(img, 0, 0);
    const rng = random(18803);
    for (let i = 0; i < 450; i++) {
      const x = Math.floor(rng() * period), y = Math.floor(4 + rng() * 139);
      if (Math.hypot(x - 484, y - 50) < 21 || (y > 98 && rng() > 0.32)) continue;
      const big = i % 51 === 0;
      c.fillStyle = big ? "#dce9e2" : ["#9694b0", "#8795b5", "#adb7c9", "#767297"][i % 4];
      c.fillRect(x, y, big ? 2 : 1, 1);
      if (big) {
        c.fillStyle = "#859bb6";
        c.fillRect(x, y - 2, 1, 2); c.fillRect(x, y + 1, 1, 2);
        c.fillRect(x - 2, y, 2, 1); c.fillRect(x + 2, y, 1, 1);
      }
    }
    // A hammered silver crescent, cut away on the side facing the aurora.
    for (let yy = -16; yy <= 16; yy++) {
      for (let xx = -16; xx <= 16; xx++) {
        if (xx * xx + yy * yy > 254 || (xx - 6) ** 2 + (yy + 6) ** 2 < 232) continue;
        c.fillStyle = xx * xx + yy * yy > 236 ? "#b5c6cb" : (xx - 6) ** 2 + (yy + 6) ** 2 < 268 ? "#bdb8c8" : "#f1e8cb";
        c.fillRect(484 + xx, 50 + yy, 1, 1);
      }
    }
    // Wind tears the high cirrus into flat, staggered streaks.
    for (let i = 0; i < 31; i++) {
      const x = Math.floor(rng() * period), y = Math.floor(85 + rng() * 56);
      const n = Math.floor(3 + rng() * 6);
      for (let j = 0; j < n; j++) {
        c.fillStyle = j % 3 ? "rgba(149,141,178,.24)" : "rgba(193,168,181,.24)";
        const xx = wrap(x + Math.floor(rng() * 62)), len = Math.ceil(5 + rng() * 31);
        c.fillRect(xx, y + (j >> 1), len, 1);
        if (xx + len > period) c.fillRect(xx - period, y + (j >> 1), len, 1);
      }
    }
  }

  function distantRange(c: CanvasRenderingContext2D): void {
    const points: Point[] = [[0, 175]];
    for (let x = 0; x <= period; x += 4) {
      const a = tau * x / period;
      const zig = Math.abs(Math.sin(a * 9.0 + 0.2 * Math.sin(a * 15)));
      const top = 127 + 12 * Math.sin(a * 2.0 + 0.8) + 13 * zig + 4 * Math.sin(a * 19) + 2 * Math.sin(a * 45);
      points.push([x, top]);
    }
    points.push([period, 220], [0, 220]);
    shape(c, "#78769c", points);
    const rng = random(5061);
    for (let i = 2; i < points.length - 3; i += 2) {
      const [x, y] = points[i];
      if (points[i - 1][1] > y && rng() < 0.46) {
        shape(c, "#a09bb5", [[x - 9, y + 14], [x + 2, y], [x + 4, y + 2], [x + 1, y + 1], [x - 3, y + 9]]);
      }
    }
  }

  function mountains(c: CanvasRenderingContext2D): void {
    // Overlapping massifs, each with its own bent spine, snowfield and cliff faces.
    const rng = random(62101);
    const peaks: {x: number; y: number; l: number; r: number; seed: number}[] = [];
    for (let x = 28; x < period; x += 81 + Math.floor(rng() * 47)) {
      peaks.push({x, y: 104 + rng() * 58, l: 86 + rng() * 52, r: 73 + rng() * 72, seed: rng() * 0xffffffff});
    }
    peaks.sort((a, b) => a.y - b.y);
    for (const peak of peaks) {
      for (const shift of [-period, 0, period]) {
        const x = peak.x + shift, y = peak.y, l = peak.l, r = peak.r, base = 197;
        if (x + r < 0 || x - l > period) continue;
        const relief = base - y;
        const rr = random(peak.seed);
        const levels = ["#626e99", "#566a91", "#5c638c"];
        const tone = levels[Math.floor(rr() * levels.length)];
        const summit: Point[] = [
          [x - l, base], [x - l * 0.68, y + relief * 0.58], [x - l * 0.56, y + relief * 0.53],
          [x - l * 0.44, y + relief * 0.31], [x - l * 0.32, y + relief * 0.34],
          [x - l * 0.14, y + relief * 0.11], [x - l * 0.09, y + relief * 0.12],
          [x, y], [x + r * 0.12, y + relief * 0.15], [x + r * 0.17, y + relief * 0.12],
          [x + r * 0.37, y + relief * 0.39], [x + r * 0.48, y + relief * 0.36], [x + r, base]
        ];
        shape(c, tone, summit);
        shape(c, "#484e76", [[x, y + 1], ...summit.slice(8), [x + r * 0.32, base - 5],
          [x + r * 0.29, y + relief * 0.63], [x + r * 0.18, y + relief * 0.54],
          [x + r * 0.14, y + relief * 0.27], [x + 3, y + relief * 0.18]]);
        shape(c, "#979cb5", [...summit.slice(2, 8), [x - 2, y + relief * 0.12],
          [x - 10, y + relief * 0.26], [x - 8, y + relief * 0.18], [x - l * 0.3, y + relief * 0.43],
          [x - l * 0.26, y + relief * 0.33], [x - l * 0.45, y + relief * 0.46], [x - l * 0.43, y + relief * 0.39]]);
        shape(c, "#747d9c", [[x + r * 0.17, y + relief * 0.12], [x + r * 0.26, y + relief * 0.29],
          [x + r * 0.2, y + relief * 0.25], [x + r * 0.16, y + relief * 0.35], [x + r * 0.17, y + relief * 0.24], [x + r * 0.12, y + relief * 0.25]]);
        for (let i = 0; i < 15; i++) {
          const d = rr() * 0.93;
          const xx = x - l * (0.05 + 0.57 * d), yy = y + relief * (0.24 + d * 0.57 + rr() * 0.15);
          shape(c, i % 3 === 0 ? "#898ba6" : "#727998", [[xx, yy], [xx + 5 + rr() * 8, yy - 3 - rr() * 7], [xx + 2, yy + 1]]);
        }
      }
    }
  }

  function pine(c: CanvasRenderingContext2D, x: number, y: number, h: number, ink: string): void {
    const w = h * 0.23;
    shape(c, ink, [[x + 1, y-h], [x + w*.58, y-h*.55], [x+w*.34, y-h*.59],
      [x+w, y-h*.16], [x+w*.58, y-h*.23], [x+w*.78, y], [x-w*.78, y],
      [x-w*.53, y-h*.23], [x-w, y-h*.18], [x-w*.35, y-h*.58], [x-w*.61, y-h*.52]]);
  }

  function village(c: CanvasRenderingContext2D): void {
    const rng = random(90123);
    // A shoulder of open spruce interrupts the sheer mountains along the water.
    const shoulder = (x:number) => 177 + 5*Math.sin(tau*x/period*3 + .2) - 7*Math.cos(tau*x/period*5) + 3*Math.sin(tau*x/period*9);
    const hill: Point[] = [];
    for (let x=0;x<=period;x+=3) hill.push([x,shoulder(x)]);
    shape(c,"#555d81",[...hill,[period,205],[0,205]]);
    for (let i=0;i<740;i++) {
      const x=Math.floor(rng()*period);
      if (Math.cos(tau*x/period*5)<.16) continue;
      const h=3+Math.floor(rng()*6), y=Math.floor(shoulder(x)+1);
      pine(c,x,y,h,"#555d81");
    }
    const bank = (x: number) => 190 + 6 * Math.sin(tau * x / period * 3 + 0.5) + 4 * Math.sin(tau * x / period * 8);
    const ridge: Point[] = [];
    for (let x = 0; x <= period; x += 2) ridge.push([x, bank(x) - 4]);
    shape(c, "#474b70", [...ridge, [period, 207], [0, 207]]);
    for (let i = 0; i < 308; i++) {
      const x = Math.floor(rng() * period), y = Math.floor(bank(x)) + 1;
      if (Math.sin(x * 0.026) < 0.2) continue;
      pine(c, x, y - 3, 6 + rng() * 14, "#45486a");
    }
    const villages = [80, 238, 381, 603, 802, 910, 1110, 1220];
    for (const center of villages) {
      const range = 6 + Math.floor(rng() * 7);
      for (let j = 0; j < range; j++) {
        const x = Math.floor(center + (j - range * 0.5) * 6.5 + rng() * 4), y = Math.floor(bank(x) + 6);
        const w = 6 + Math.floor(rng() * 8), wall = 5 + Math.floor(rng() * 8), roof = 3 + Math.floor(rng() * 6);
        const top = y - wall, peak = x + Math.floor(w * (0.32 + rng() * 0.4));
        c.fillStyle = j % 2 ? "#4d4968" : "#484761"; c.fillRect(x, top, w, wall);
        shape(c, j % 2 ? "#5a5470" : "#585c79", [[x-1,top], [peak,top-roof], [x+w+1,top]]);
        shape(c, "#85839b", [[x-1, top], [peak, top-roof], [peak+1, top-roof+1], [x+2, top]]);
        if (rng() > 0.4) {
          c.fillStyle = "#57536e"; c.fillRect(x+w-3,top-roof+1,2,roof-1);
        }
        for (let k = 1; k < w-1; k += 4) {
          c.fillStyle = rng() > 0.4 ? ["#c29486","#d2aa8d","#a97c81"][j % 3] : "#666176";
          c.fillRect(x + k, top + 2, rng() < 0.55 ? 1 : 2, 2);
        }
      }
    }
    for (const x of [205, 582, 883, 1195]) {
      const base = Math.floor(bank(x) + 4), tall = x === 205 || x === 883 ? 39 : 29;
      const top = base - tall;
      shape(c, "#3e425f", [[x-8,base], [x-7,base-11], [x-4,base-15], [x-4,top+11],
        [x-6,top+12], [x-2,top+5], [x+1,top-6], [x+2,top+5], [x+6,top+12],
        [x+4,top+12], [x+5,base-8], [x+12,base-10], [x+16,base]]);
      shape(c, "#8a89a3", [[x-6,top+12],[x-2,top+5],[x+1,top-6],[x,top+5],[x-3,top+12]]);
      c.fillStyle="#c2a18e";c.fillRect(x-1,top+14,2,3);
      c.fillStyle="#454562"; c.fillRect(x+1,top-10,1,7);
      c.fillRect(x-1,top-8,5,1);
    }
    const quay: Point[] = [];
    for (let x = 0; x <= period; x += 3) quay.push([x, 197 + 2 * Math.sin(x * tau * 7 / period) + 1 * Math.sin(x * tau * 23 / period)]);
    shape(c,"#444967",[...quay,[period,210],[0,210]]);
  }

  function harbor(c: CanvasRenderingContext2D): void {
    const rng = random(76311);
    const gradient = c.createLinearGradient(0,201,0,342);
    gradient.addColorStop(0,"#838599"); gradient.addColorStop(.12,"#657893");
    gradient.addColorStop(.45,"#455f80"); gradient.addColorStop(1,"#253a60");
    c.fillStyle=gradient; c.fillRect(0,202,period,140);
    for (let i=0;i<2000;i++) {
      const x=Math.floor(rng()*period), y=202+Math.floor(rng()**1.55*138);
      const width=Math.floor(1+rng()*(4+(y-202)*.12));
      c.fillStyle=i%3===0?"rgba(169,171,181,.35)":"rgba(66,79,116,.23)";
      c.fillRect(x,y,width,1);
      if (x+width>period) c.fillRect(x-period,y,width,1);
    }
    for (const x of [84,199,237,365,597,807,890,1111,1226]) {
      for (let j=0;j<16;j++) {
        const z=rng(), y=203+Math.floor(z*26), shift=(rng()-.5)*(5+z*12);
        c.fillStyle="rgba(224,174,148,"+(0.38*(1-z))+")";
        c.fillRect(Math.floor(x+shift),y,1+Math.floor(rng()*5),1);
      }
    }
    // Tiny fishing craft and rigging mark the scale between quay and street.
    for (const x of [135, 419, 704, 1025]) {
      const y=210+Math.floor(rng()*7);
      shape(c,"#4b526c",[[x-9,y-2],[x+9,y-2],[x+5,y+1],[x-5,y+1]]);
      c.fillStyle="#5c5e7c";c.fillRect(x-1,y-15,1,13);
      shape(c,"#9e98a7",[[x-2,y-14],[x-2,y-4],[x-8,y-4]]);
      shape(c,"#75768c",[[x,y-12],[x+5,y-4],[x,y-4]]);
      c.fillStyle="#7e859d";c.fillRect(x-6,y+3,12,1);
    }
  }

  function tiled(c: CanvasRenderingContext2D, source: Surface, offset: number, width: number): void {
    for (let x=-Math.floor(wrap(offset));x<width;x+=period) c.drawImage(source,x,0);
  }

  export function draw(c: CanvasRenderingContext2D, w: number, h: number, travel: number, time: number, overhead: number): void {
    if (!plates) plates = [surface(sky),surface(distantRange),surface(mountains),surface(village),surface(harbor)];
    const scale=h/height, width=Math.ceil(w/scale), tilt=clamp(overhead);
    const drift=Math.round(tilt*65);
    c.save();
    c.scale(scale,scale); c.imageSmoothingEnabled=false;
    c.fillStyle="#293c59";c.fillRect(0,0,width,height);
    c.translate(0,-drift);
    tiled(c,plates[0],travel*.022,width);
    // Subdued star scintillation is separate from the cached sky painting.
    for (let i=0;i<19;i++) {
      const x=wrap(i*137+23-travel*.022), y=11+(i*37)%69;
      if (x>width || Math.sin(time*.8+i*6.86)<.65) continue;
      c.fillStyle="#c6d5de";c.fillRect(Math.round(x),y,1,1);
    }
    tiled(c,plates[1],travel*.071,width);
    tiled(c,plates[2],travel*.12,width);
    tiled(c,plates[3],travel*.19,width);
    tiled(c,plates[4],travel*.19,width);
    for (let i=0;i<24;i++) {
      const x=wrap(i*89+Math.floor(Math.sin(time*.65+i)*2)-travel*.19), y=204+(i*17)%55;
      if (x>width || Math.sin(time*1.3+i*8.12)<.5) continue;
      c.fillStyle="rgba(194,183,181,.42)";c.fillRect(Math.round(x),y,2+i%5,1);
    }
    c.restore();
  }
}
