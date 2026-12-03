/** Hand-pixelled cast and postal props. All dimensions below are logical art pixels. */
namespace WinterCast {
  export type Motion = 'idle' | 'run' | 'jump' | 'throw';
  export type Mail = 'letter' | 'gift' | 'stamp';
  type Art = CanvasRenderingContext2D;
  const ink = '#15172c', shadow = '#292640', navy = '#243958', blue = '#315c81';
  const lightBlue = '#5790a2', ice = '#a1dacb', soot = '#3b2e3b';
  const hair = '#955440', hairLight = '#d28b4c', skinShade = '#b86f56';
  const skin = '#e6a274', skinLight = '#ffce94', red = '#b43f4e';
  const coral = '#fa705a', leather = '#a16241', ochre = '#df9e59', brass = '#f5d18b';
  const cache = new Map<string, HTMLCanvasElement>();
  function art(key: string, w: number, h: number, paint: (c: Art) => void): HTMLCanvasElement {
    const existing = cache.get(key);
    if (existing) return existing;
    const image = document.createElement('canvas');
    image.width = w;
    image.height = h;
    const c = image.getContext('2d')!;
    c.imageSmoothingEnabled = false;
    paint(c);
    cache.set(key, image);
    return image;
  }
  function rect(c: Art, color: string, x: number, y: number, w = 1, h = 1): void {
    c.fillStyle = color;
    c.fillRect(x, y, w, h);
  }
  // Scanline rasterisation preserves stepped curves at all device pixel ratios.
  function shape(c: Art, color: string, ...p: number[]): void {
    let lo = p[1], hi = p[1];
    for (let i = 3; i < p.length; i += 2) { lo = Math.min(lo, p[i]); hi = Math.max(hi, p[i]); }
    c.fillStyle = color;
    for (let y = lo; y < hi; y++) {
      const xs: number[] = [], mid = y + .5;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
        const a = p[i + 1], b = p[j + 1];
        if ((a > mid) !== (b > mid)) xs.push(p[i] + (mid - a) * (p[j] - p[i]) / (b - a));
      }
      xs.sort((a, b) => a - b);
      for (let i = 0; i + 1 < xs.length; i += 2) {
        const left = Math.ceil(xs[i] - .5), right = Math.ceil(xs[i + 1] - .5);
        if (right > left) c.fillRect(left, y, right - left, 1);
      }
    }
  }
  function line(c: Art, color: string, x: number, y: number, xx: number, yy: number, width = 1): void {
    const dx = Math.abs(xx - x), dy = -Math.abs(yy - y);
    const sx = x < xx ? 1 : -1, sy = y < yy ? 1 : -1;
    let error = dx + dy;
    c.fillStyle = color;
    for (;;) {
      c.fillRect(x - (width >> 1), y - (width >> 1), width, width);
      if (x === xx && y === yy) break;
      const twice = 2 * error;
      if (twice >= dy) { error += dy; x += sx; }
      if (twice <= dx) { error += dx; y += sy; }
    }
  }
  function limb(c: Art, x: number, y: number, kneeX: number, kneeY: number, endX: number, endY: number, far: boolean): void {
    line(c, ink, x, y, kneeX, kneeY, 5); line(c, ink, kneeX, kneeY, endX, endY, 4);
    line(c, far ? shadow : blue, x, y, kneeX, kneeY, 3);
    line(c, far ? navy : lightBlue, kneeX, kneeY, endX, endY - 2, 2);
    shape(c, ink, endX - 2,endY - 2, endX + 1,endY - 2, endX + 3,endY, endX + 6,endY + 1, endX + 5,endY + 3, endX - 3,endY + 3);
    rect(c, far ? soot : '#785046', endX - 2, endY - 1, 4, 2);
    rect(c, far ? hair : ochre, endX + 2, endY + 1, 2);
  }
  function arm(c: Art, sx: number, sy: number, ex: number, ey: number, hx: number, hy: number, far: boolean): void {
    line(c, ink, sx,sy,ex,ey, 6); line(c, ink, ex,ey,hx,hy, 5);
    line(c, far ? navy : blue, sx,sy,ex,ey, 4);
    line(c, far ? navy : lightBlue, ex,ey,hx,hy, 3);
    rect(c, brass, hx-1,hy-1, 3); rect(c, far ? skinShade : skin, hx-1,hy-2, 3, 2);
  }
  function side(c: Art, motion: Motion, frame: number): void {
    const run = motion === 'run', jump = motion === 'jump', toss = motion === 'throw';
    const beats = [0, .71, 1, .71, 0, -.71, -1, -.71], wave = beats[frame % 8];
    const high = run ? -(frame % 4 === 1 || frame % 4 === 2 ? 1 : 0) : 0;
    const lean = run ? 2 : jump ? 1 : 0;
    const foot = (front: boolean) => {
      const stride = (front ? 1 : -1) * wave;
      if (run) {
        const rise = Math.round(5 * Math.max(-stride, 0));
        return [22 + Math.round(6 * stride), 44 - rise, 21 + Math.round(10 * stride), 51 - rise];
      }
      if (jump) return front ? [30, 39, 29, 44] : [16, 41, 10, 43];
      return front ? [24, 44, 25, 51] : [20, 45, 17, 51];
    };
    let leg = foot(false);
    limb(c,22,35 + high,leg[0],leg[1],leg[2],leg[3],true);
    leg = foot(true);
    limb(c,22,35 + high,leg[0],leg[1],leg[2],leg[3],false);
    c.save(); c.translate(0, high);
    arm(c,23 + lean,24, 27 + Math.round(3 * wave),27, toss ? 39 : 27 + Math.round(7 * wave), toss ? 22 : 30, true);
    // Split tail of the postal greatcoat; the crimson scarf trails independently.
    shape(c, ink,20+lean,19,27+lean,22,26,31,30,39,20,38,16,40,10,39,15,30,15,24);
    shape(c, navy,20+lean,21,26+lean,23,24,31,28,37,21,35,17,37,13,38,17,29);
    shape(c, blue,17+lean,24,22+lean,21,24,26,20,34,14,37,17,31);
    shape(c, lightBlue,17+lean,24,20+lean,22,18,29,15,32);
    rect(c, brass, 24,29, 1,2); rect(c, ochre, 25,33);
    shape(c, ink,19+lean,20,22+lean,22,15,25,12,23,7,24,9,21,4,19,10,20,13,19);
    shape(c, red,19+lean,21,18,23,13,24,11,22,7,22,9,21,8,20,13,21);
    rect(c, coral,11,20, 4);
    // Ear, cheek, pointed nose and upturned black visor.
    c.save(); c.translate(lean,toss ? -1 : motion === 'idle' && frame===3 ? 1 : 0);
    shape(c, ink,17,8,27,7,30,10,30,13,33,15,34,16,30,17,29,21,25,23,21,22,20,19,16,17,15,13);
    shape(c, skinShade,18,11,27,10,29,12,29,14,32,16,28,17,28,20,25,21,22,20,21,17,18,16);
    shape(c, skin,22,11,28,10,28,13,30,15,32,16,28,16,27,19,25,20,23,19);
    rect(c, skinLight,26,13,2,2); rect(c, skinLight,29,15,2);
    rect(c, ink,26,12,2); rect(c, '#fff2cb',26,13); rect(c, ink,27,13);
    rect(c, '#8a4b48', 26,18,3); rect(c, skinLight,24,19,2);
    shape(c, hair,17,10,24,10,23,12,20,12,21,15,19,16,17,14,16,12);
    rect(c, skin,19,14,2,2);rect(c, hairLight,17,11,3);
    shape(c, ink,13,8,15,5,18,5,19,3,26,2,30,3,32,6,30,9,34,9,34,10,27,12,22,11,16,12);
    shape(c, blue,15,8,17,6,20,6,20,4,26,3,30,4,30,7,25,8,18,10);
    shape(c, lightBlue,18,6,21,4,26,3,29,4,24,5,21,7);
    rect(c, ice,22,4,3); rect(c, brass,27,6,2,3); rect(c, ochre,26,8);
    line(c, '#baa17a',18,10,25,9); rect(c, '#617383',29,9,4);
    shape(c, red,20,19,23,20,28,20,27,23,22,24,19,22);
    rect(c, coral,22,21,4); c.restore();
    // Diagonal strap and a leather flap secured with a two-tone brass clasp.
    line(c, ink,23+lean,23,15,32, 3); line(c, ochre,23+lean,23,15,32, 1);
    shape(c, ink,10,29,17,28,19,30,18,37,11,38,8,36,8,31);
    shape(c, leather,10,30,16,29,18,30,17,36,11,37,10,35);
    shape(c, ochre,9,31,17,29,17,32,13,34,10,33);
    rect(c, brass,13,32,2,2);rect(c, hair,13,34,2);
    if (toss) arm(c,23+lean,25,30,22,37,18,false);
    else if (jump) arm(c,22+lean,25,19,22,16,19,false);
    else if (run) arm(c,22+lean,25,22-Math.round(wave*4),30,23-Math.round(wave*8),28-Math.round(wave*2),false);
    else arm(c,22+lean,25,25,30,23,33,false);
    c.restore();
  }
  function back(c: Art, motion: Motion, frame: number, top: boolean): void {
    const wave = motion === 'run' ? [0,1,2,1,0,-1,-2,-1][frame % 8] : 0;
    const jump = motion === 'jump';
    c.save();
    // Foreshorten the upper body but retain a fixed foot anchor from every camera.
    if (top) { c.translate(0,18); c.scale(1,.66); }
    limb(c,19,35,17,43 - wave,17,jump ? 46 : 50 - Math.max(0,wave),true);
    limb(c,25,35,27,43 + wave,26,jump ? 45 : 50 + Math.min(0,wave),false);
    arm(c,17,24,14,29 - wave,12,motion === 'throw' ? 20 : 31 - wave, true);
    arm(c,26,24,31,27 + wave,32,motion === 'throw' ? 17 : 30 + wave, false);
    shape(c, ink,17,19,24,18,29,22,27,29,31,39,23,38,20,40,13,38,16,29,14,24);
    shape(c, blue,18,21,24,20,27,23,25,29,29,37,23,36,21,38,15,37,18,28);
    shape(c, navy,21,22,25,21,26,24,24,29,27,36,22,35,20,37,18,36,21,29);
    line(c,lightBlue,16,25,20,22); line(c,ink,24,22,14,32,3); line(c,ochre,24,22,14,32);
    shape(c,ink,9,29,17,28,19,30,17,37,9,36);
    shape(c,leather,10,30,16,29,18,30,16,35,10,35);
    shape(c,ochre,10,30,17,29,16,32,11,33);rect(c,brass,13,32,2,2);
    shape(c, red,17,18,25,18,27,21,24,23,20,22,18,26,15,25,17,21);
    rect(c,coral,19,20,6);
    shape(c,ink,14,9,18,6,26,7,29,11,28,17,25,20,19,20,15,17);
    shape(c,hair,15,12,27,11,28,15,25,18,21,19,17,17);
    rect(c,hairLight,16,15,3);rect(c,skin,27,14,2,3);
    const crown = top ? -1 : 0;
    c.translate(0,crown);
    shape(c,ink,12,9,14,5,20,2,26,2,30,5,30,10,33,12,28,13,24,14,18,14,14,12);
    shape(c, navy,14,9,15,6,20,3,26,3,29,6,29,10,25,12,18,12);
    shape(c,blue,15,7,20,4,26,4,28,6,27,9,22,11,16,10);
    shape(c,lightBlue,16,7,20,4,25,4,22,6,19,6,18,8);
    rect(c,brass,15,10,2);rect(c,ice,21,4,3);rect(c,ochre,26,11,3);
    c.restore();
  }
  export function jesper(t: number, motion: Motion, facing: number, view: number): HTMLCanvasElement {
    const frame = Math.floor(Math.max(0,t) * (motion === 'idle' ? 2 : 12)) % (motion === 'idle' ? 4 : 8);
    const angle = Math.min(2,Math.max(0,Math.round(view)));
    return art('j'+motion+frame+'/'+(facing < 0 ? '-' : '+')+angle,44,54,c => {
      if (facing < 0) { c.translate(44,0); c.scale(-1,1); }
      if (angle === 0) side(c,motion,frame); else back(c,motion,frame,angle === 1);
    });
  }

  /** Larger, separately drawn portrait so the face reads at HUD scale. */
  export function portrait(): HTMLCanvasElement {
    return art('portrait',64,64,c => {
      shape(c,ink,1,64,2,57,9,51,20,47,24,41,22,35,17,30,16,20,22,12,35,10,45,13,49,22,49,28,57,34,57,36,51,37,50,43,44,49,39,51,45,54,54,57,60,64);
      shape(c,navy,3,64,5,57,13,52,23,48,36,49,44,55,55,59,59,64);
      shape(c,blue,6,64,8,57,21,50,25,53,20,63);
      shape(c,lightBlue,6,60,10,55,20,51,18,54,12,57,10,60);
      shape(c,leather,11,64,16,61,24,56,25,59,19,64);
      line(c,ochre,13,63,24,56);
      shape(c,blue,33,54,38,52,47,57,42,58,45,61,42,64);
      rect(c,brass,39,60,2,2); rect(c,ice,43,55,3);
      shape(c,skinShade,24,36,33,36,40,48,36,54,29,54,23,48,26,44);
      shape(c,skin,28,40,38,42,39,48,36,51,32,50);
      shape(c,skinShade,21,20,36,15,46,20,48,27,47,30,55,34,55,35,49,36,48,42,44,47,38,48,32,44,27,37,24,36,21,38,17,35,17,30,19,28,21,28);
      shape(c,skin,26,21,38,17,44,21,47,26,45,29,47,32,53,34,49,35,47,35,46,41,43,44,38,45,32,40,28,34);
      shape(c,skinLight,34,22,42,21,45,23,46,26,43,27,40,26,39,23);
      shape(c,skinLight,39,30,44,29,48,33,53,34,48,35,43,33,40,33);
      shape(c,skinLight,36,38,40,37,46,36,45,39,42,41,38,41);
      shape(c,hair,17,23,31,18,35,18,32,22,28,24,29,27,26,30,25,35,22,32,22,29,19,28,20,33,18,32,16,29);
      shape(c,hairLight,18,24,29,20,26,24,21,25,20,27);
      shape(c,skin,19,30,21,30,24,33,23,36,21,36,18,34);
      rect(c,skinLight,19,31,2);rect(c,'#a15d4e',21,33,2);
      // One raised eyebrow and a long crooked grin give him his postman's swagger.
      shape(c,soot,30,27,33,24,39,23,40,25,36,25,32,27);
      shape(c,soot,42,22,45,22,47,24,44,24);
      shape(c,'#fff0c5',32,28,36,26,39,26,40,28,37,30,33,30);
      rect(c, '#344859',36,26,3,3); rect(c,ink,37,27,2,2); rect(c,'#fff6d7',37,26);
      rect(c,skinLight,31,30,4); rect(c,ink,45,26,2,2); rect(c,'#fff0c5',44,26);
      rect(c, '#8d534d',45,34,2); rect(c,skinLight,49,33,3);
      shape(c,'#704246',35,37,39,38,46,36,48,36,46,39,41,41,38,40);
      shape(c,'#ffdfac',38,38,42,38,46,37,45,38,41,39);
      rect(c,skinLight,40,43,3);
      shape(c,ink,11,22,12,17,15,15,17,11,23,10,27,6,37,4,44,6,47,9,48,13,54,14,55,16,48,19,41,21,32,21,25,23,19,25,14,25);
      shape(c,navy,13,21,15,17,17,16,19,12,25,12,28,8,36,6,42,7,45,9,46,13,40,16,31,17,20,23,15,23);
      shape(c,blue,15,20,17,17,20,13,26,13,29,9,37,7,42,8,44,10,39,13,29,15,21,19);
      shape(c,lightBlue,20,13,26,12,29,9,36,7,40,8,35,9,32,11,28,12,25,14,20,15);
      rect(c,ice,33,8,4);rect(c,lightBlue,15,20,4);
      shape(c,'#354253',27,18,39,14,48,13,53,15,47,17,38,18,33,20,27,21);
      line(c,ochre,18,22,28,18);line(c,brass,22,20,27,18);rect(c,lightBlue,47,14,4);
      shape(c,ochre,37,11,39,9,42,10,43,12,41,15,37,15);
      rect(c,brass,39,10,2,3);rect(c,skinLight,38,12,2);rect(c,navy,40,13);
      shape(c,ink,21,45,25,46,32,49,38,48,40,51,37,56,29,57,22,54,17,58,13,55,18,50);
      shape(c,red,20,48,25,47,33,50,38,49,37,53,31,56,24,53,21,52,16,56,16,53);
      shape(c,coral,22,48,25,48,32,51,36,50,34,53,28,53);
      rect(c,'#ffad76',24,49,4);
    });
  }

  export function postage(kind: Mail, t: number): HTMLCanvasElement {
    const phase = Math.floor(Math.max(0,t) * 6) % 8;
    return art(kind+phase,20,20,c => {
      if (kind === 'letter') {
        shape(c,ink,2,6,15,3,18,4,19,13,17,15,4,17,2,15);
        shape(c,'#e8b282',3,7,16,4,17,5,18,13,5,16,3,15);
        shape(c,'#ffe8ae',3,7,16,4,13,9,10,11,7,10);
        line(c,'#b57666',4,14,7,10); line(c,'#c08365',12,9,17,12);
        rect(c,coral,9,10,3,2); rect(c,'#fff4cc',5,7,3);
      } else if (kind === 'gift') {
        shape(c,ink,2,7,7,6,5,3,6,2,9,3,11,5,13,2,16,2,17,4,14,6,18,7,18,16,11,18,3,16);
        shape(c,'#ad3a50',4,8,11,7,17,8,16,15,11,17,4,15);
        shape(c,coral,3,7,11,5,17,7,11,10,3,9);
        shape(c,'#ed6660',4,10,10,11,10,16,4,14);
        shape(c,brass,7,7,12,6,14,7,10,8,10,16,8,15);
        shape(c,ochre,11,9,15,8,15,14,13,15,13,9);
        line(c,brass,10,6,7,3);line(c,brass,11,6,14,3);rect(c,'#fff4be',7,3,2);rect(c,skinLight,14,3,2);
      } else {
        // Perforated aqua stamp with a golden North Star at its center.
        rect(c,ink,3,3,14,14); rect(c,ice,4,4,12,12);
        for (let i=4; i<16; i+=3) {
          rect(c,ice,i,2,2,2);rect(c,ice,i,16,2,2);
          rect(c,ice,2,i,2,2);rect(c,ice,16,i,2,2);
        }
        rect(c,'#326a78',5,5,10,10);rect(c,'#4d9b96',6,6,8,8);
        shape(c,brass,10,5,11,8,14,9,11,10,10,14,9,11,6,10,9,8);
        rect(c,'#fff7c9',9,9,2,2);
      }
      if (phase < 3) {
        const x = phase === 0 ? 16 : 17, y = phase === 2 ? 3 : 2;
        rect(c,'#fff7cf',x,y,1,3);rect(c,'#fff7cf',x-1,y+1,3);
      }
    });
  }
}
