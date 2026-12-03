/** Original, pixel-grid elevation sprites for the Smeerensburg waterfront. */
namespace WinterTown {
  type Point = [number, number];
  type Paint = CanvasRenderingContext2D;

  const ink = "#201b35", deep = "#332841", trim = "#674551";
  const snowShade = "#6592a4", snow = "#b8d2cb", snowLight = "#edf0cf";
  const houseCache = new Map<string, HTMLCanvasElement>();
  const pineCache = new Map<number, HTMLCanvasElement>();
  let lightSprite: HTMLCanvasElement | undefined;

  const paints = [
    ["#495976", "#35435d", "#728397", "#38445c", "#2c354d", "#c79172"],
    ["#875365", "#654455", "#ab7180", "#593d51", "#46364a", "#d29b71"],
    ["#447477", "#345861", "#65918c", "#344d5b", "#29394b", "#d1a37c"],
    ["#a16d58", "#765044", "#bd8569", "#614747", "#42353e", "#e4ae79"],
    ["#656587", "#484965", "#8785a1", "#413d58", "#302e46", "#cf9e86"]
  ];

  function random(seed: number): () => number {
    let n = seed >>> 0;
    return () => {
      n += 0x6d2b79f5;
      let m = Math.imul(n ^ (n >>> 15), n | 1);
      m ^= m + Math.imul(m ^ (m >>> 7), m | 61);
      return ((m ^ (m >>> 14)) >>> 0) / 4294967296;
    };
  }

  function surface(w: number, h: number): HTMLCanvasElement {
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    return canvas;
  }

  function box(c: Paint, color: string, x: number, y: number, w: number, h: number) {
    c.fillStyle = color;
    c.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h));
  }

  // Scanline fills and stepped lines keep diagonal silhouettes on whole pixels.
  function shape(c: Paint, color: string, pts: Point[]) {
    c.fillStyle = color;
    const min = Math.floor(Math.min(...pts.map(p => p[1])));
    const max = Math.ceil(Math.max(...pts.map(p => p[1])));
    for (let y = min; y < max; y++) {
      const scan = y + 0.5, cuts: number[] = [];
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length];
        if ((a[1] <= scan && b[1] > scan) || (b[1] <= scan && a[1] > scan)) {
          cuts.push(a[0] + (scan - a[1]) * (b[0] - a[0]) / (b[1] - a[1]));
        }
      }
      cuts.sort((a, b) => a - b);
      for (let j = 0; j + 1 < cuts.length; j += 2) {
        const x = Math.ceil(cuts[j] - 0.5);
        c.fillRect(x, y, Math.ceil(cuts[j + 1] - 0.5) - x, 1);
      }
    }
  }

  function line(c: Paint, color: string, ax: number, ay: number, bx: number, by: number, width = 1) {
    let x = Math.round(ax), y = Math.round(ay);
    bx = Math.round(bx); by = Math.round(by);
    const dx = Math.abs(bx - x), dy = -Math.abs(by - y);
    const sx = x < bx ? 1 : -1, sy = y < by ? 1 : -1;
    let err = dx + dy;
    c.fillStyle = color;
    for (;;) {
      c.fillRect(x, y, width, width);
      if (x === bx && y === by) break;
      const e = 2 * err;
      if (e >= dy) { err += dy; x += sx; }
      if (e <= dx) { err += dx; y += sy; }
    }
  }

  function plan(seed: number, style: number) {
    const s = Math.abs(style | 0) % 5;
    const rng = random(seed * 91 + s * 391 + 2321);
    const h = [104, 121, 101, 109, 125][s] + Math.floor(rng() * 5);
    const w = [102, 92, 107, 99, 95][s];
    const floor = h - 5, left = 9, right = w - 31;
    const eave = [51, 60, 47, 53, 62][s];
    const peak = left + [23, 31, 20, 37, 22][s] + Math.floor(rng() * 4);
    const top = [14, 13, 20, 18, 11][s];
    return {s, h, w, floor, left, right, eave, peak, top, depth: 21,
      wx: left + 20 + (s === 3 ? 1 : 0), wy: eave + 20};
  }

  export function windowPoint(seed: number, style: number): {x:number, y:number} {
    const p = plan(seed, style);
    return { x: p.wx, y: p.wy };
  }

  /** Endpoints of the street-facing gable in the sprite's pixel coordinates. */
  export function roofProfile(seed: number, style: number) {
    const p = plan(seed, style);
    return {eave: p.eave+3, ridge: p.top-2, peakX: p.peak, left: p.left-6, right: p.right+5};
  }

  function chimney(c: Paint, x: number, y: number, h: number, palette: string[]) {
    shape(c, ink, [[x,y+2],[x+6,y],[x+12,y+2],[x+12,y+h],[x+1,y+h+2]]);
    box(c, palette[1], x+2, y+4, 6, h-3);
    box(c, "#855c66", x+2, y+6, 4, 3);
    box(c, "#795365", x+5, y+13, 3, 2);
    box(c, "#afb9bb", x, y+1, 9, 3);
    box(c, snowLight, x+2, y, 6, 2);
    box(c, "#657c91", x+9, y+2, 3, 2);
  }

  function glowingWindow(c: Paint, cx: number, cy: number, occupied: boolean, accent: string) {
    const x = cx - 11, y = cy - 9;
    box(c, deep, x-3,y-3,28,24);
    box(c, ink,x-2,y-2,26,23);
    box(c, accent,x-1,y-1,24,21);
    box(c, "#4b3543", x,y,22,19);
    box(c, occupied ? "#ec9b51" : "#b47b66", x+1,y+1,20,16);
    box(c, occupied ? "#ffc36b" : "#d3976f", x+2,y+3,18,13);
    box(c, occupied ? "#ffe397" : "#dbad82", x+3,y+6,15,9);
    shape(c, occupied ? "#be6c53" : "#8f5960", [[x+1,y+1],[x+7,y+1],[x+5,y+6],[x+2,y+8],[x+2,y+16],[x+1,y+16]]);
    shape(c, occupied ? "#bd7250" : "#925d60", [[x+16,y+1],[x+21,y+1],[x+21,y+15],[x+19,y+15],[x+19,y+7]]);
    if (occupied) {
      // Child on the right, raising a mitten in front of the candlelight.
      box(c, "#59404b", x+11,y+6,6,5);
      box(c, "#593947", x+12,y+5,4,2);
      box(c, "#996451", x+11,y+8,3,3);
      box(c, "#4c3546", x+11,y+11,6,5);
      line(c, "#4c3546", x+15, y+12, x+18, y+9,2);
      box(c, "#5d3b48",x+18,y+7,2,3);
      box(c, "#d98b5c", x+11,y+8,1,2);
    } else {
      box(c, "#81545b", x+15,y+13,3,3);
      box(c, "#ac8b6a", x+16,y+10,1,3);
      box(c, "#f2c787", x+16,y+10,1,2);
    }
    box(c, "#6e4a4c",x+8,y+1,2,16);
    box(c, "#b17b59",x+8,y+1,1,16);
    box(c, "#976950",x+1,y+5,20,1);
    box(c, trim,x-4,y+17,30,4);
    box(c, snowShade,x-4,y+17,29,2);
    box(c, snowLight,x-3,y+17,17,1);
    for (const dx of [-5,24]) {
      box(c, "#534554",x+dx,y,3,15);
      for(let i=1;i<15;i+=4) box(c,accent,x+dx,y+i,2,1);
    }
  }

  export function house(seed: number, style: number, lit: boolean): HTMLCanvasElement {
    const key = seed + "/" + style + "/" + lit;
    const cached = houseCache.get(key);
    if (cached) return cached;
    const {s,h,w,floor,left:l,right:r,eave:e,peak:p,top:t,depth:d,wx,wy} = plan(seed,style);
    const canvas = surface(w,h), c = canvas.getContext("2d")!;
    const color = paints[s], rng = random(seed * 317 + s + 658);
    // Stone footings and an angled return wall.
    shape(c,ink,[[l-1,e],[l+1,floor+2],[r+1,floor+3],[r+d+1,floor-6],[r+d,e-7],[p+d,t-4],[p,t]]);
    shape(c,color[3],[[r,e],[r+d,e-7],[r+d,floor-8],[r,floor+1]]);
    shape(c,color[0],[[l,e],[p,t],[r,e],[r,floor-3],[l+2,floor-4]]);
    for(let y=t+7;y<floor-4;y+=4) {
      const ratio=Math.max(0, (e-y)/(e-t));
      const a=Math.ceil(l+(p-l)*ratio)+1, b=Math.floor(r-(r-p)*ratio);
      if (b<=a) continue;
      box(c,color[1],a,y,b-a,1);
      const gap=Math.max(1, Math.floor((b-a)*(.19+rng()*.55)));
      box(c,color[2],a+1,y+1,Math.min(gap,b-a-1),1);
      if(b-a>14 && rng()>.35) {
        const knot=a+4+Math.floor(rng()*(b-a-10));
        box(c,color[1],knot,y+2,Math.floor(2+rng()*5),1);
      }
      if(y>e+1){
        line(c,color[4],r+1,y,r+d-1,y-7);
        line(c,color[1],r+2,y+1,r+7,y-1);
      }
    }
    box(c,color[1],l+1,e,4,floor-e-3);
    box(c,color[2],l+2,e+5,1,floor-e-11);
    box(c,color[1],r-3,e,3,floor-e-3);
    box(c,color[4],r,e,2,floor-e);
    for(let i=l+2;i<r-1;i+=9){
      box(c,"#596574",i,floor-5,8,4);
      box(c,"#818b8e",i+1,floor-5,6,1);
    }
    // The side window sits in the return wall under an angled lintel.
    const sy=e+16;
    shape(c,ink,[[r+5,sy],[r+16,sy-4],[r+16,sy+9],[r+5,sy+13]]);
    shape(c,lit?"#e5a462":"#aa786a",[[r+7,sy+1],[r+14,sy-1],[r+14,sy+8],[r+7,sy+11]]);
    line(c,"#6b5056",r+7,sy+5,r+14,sy+3);
    box(c,"#71515a",r+10,sy+1,1,9);
    line(c,snowShade,r+4,sy+13,r+17,sy+8);

    // A recessed front door with a frosted fanlight, brass handle and stone steps.
    const door = r - 19;
    box(c,deep,door-3,floor-33,18,31);
    box(c,color[5],door-2,floor-32,16,28);
    box(c,ink,door,floor-30,12,26);
    box(c,color[3],door+1,floor-28,10,23);
    box(c,"#b87964",door+2,floor-27,8,6);
    box(c,"#f0bd79",door+3,floor-26,6,4);
    box(c,trim,door+5,floor-27,1,6);
    box(c,color[1],door+2,floor-17,3,9);
    box(c,color[1],door+6,floor-17,3,9);
    box(c,"#e8ae68",door+9,floor-17,2,1);
    // Each household puts its trade above the door: fish, loaf, spool, star or key.
    const signX=door+5, signY=floor-39;
    box(c,ink,signX-7,signY-3,15,7);
    box(c,"#755862",signX-6,signY-2,13,5);
    const brass="#e4b485";
    if(s===0){
      shape(c,brass,[[signX-5,signY-1],[signX-2,signY],[signX,signY-2],[signX+5,signY],[signX+2,signY+2],[signX-2,signY+1],[signX-5,signY+2]]);
    }else if(s===1){
      box(c,brass,signX-4,signY-1,8,3);
      box(c,"#bd8976",signX-2,signY-1,1,1);
      box(c,"#bd8976",signX+1,signY-1,1,1);
    }else if(s===2){
      box(c,brass,signX-3,signY-2,7,1);
      box(c,brass,signX-2,signY-1,5,3);
      box(c,brass,signX-3,signY+2,7,1);
    }else if(s===3){
      box(c,brass,signX-3,signY,7,1);
      box(c,brass,signX-1,signY-1,3,3);
      box(c,brass,signX,signY-2,1,5);
    }else{
      box(c,brass,signX-4,signY-1,3,3);
      box(c,brass,signX-1,signY,6,1);
      box(c,brass,signX+3,signY+1,1,1);
    }
    box(c,snowShade,door-4,floor-4,20,3);
    box(c,snowLight,door-3,floor-4,15,1);
    box(c,ink,door-6,floor,24,2);
    box(c,"#8aabb1",door-6,floor-1,23,2);
    box(c,"#d4dfd1",door-5,floor-1,14,1);
    glowingWindow(c,wx,wy,lit,color[5]);

    // Loft, carved braces, and pattern in the gable.
    const midY = e-9;
    line(c, color[1],l+4,e+1,p,t+6,2);
    line(c, color[1],p,t+6,r-2,e+1,2);
    line(c, color[5],l+5,e+1,l+12,e-5);
    box(c,color[1],l+5,e+1,r-l-8,3);
    box(c,color[5],l+6,e+2,r-l-11,1);
    shape(c,ink,[[p-5,midY-4],[p,midY-10],[p+6,midY-4],[p+6,midY+4],[p-5,midY+4]]);
    shape(c,"#ad7568",[[p-3,midY-3],[p,midY-7],[p+4,midY-3],[p+4,midY+2],[p-3,midY+2]]);
    box(c,"#f2b677",p-2,midY-2,5,4);
    box(c,trim,p,midY-5,1,7);
    box(c,trim,p-3,midY-1,7,1);
    box(c,snow,p-6,midY+3,13,2);
    if(s===4){
      shape(c,deep,[[p-6,midY-5],[p-3,midY-8],[p+3,midY-8],[p+6,midY-5],[p+6,midY+1],[p+3,midY+4],[p-3,midY+4],[p-6,midY+1]]);
      shape(c,"#debb89",[[p-5,midY-4],[p-2,midY-7],[p+2,midY-7],[p+5,midY-4],[p+5,midY],[p+2,midY+3],[p-2,midY+3],[p-5,midY]]);
      line(c,"#594958",p,midY-2,p,midY-5);
      line(c,"#594958",p,midY-2,p+3,midY-1);
    }
    for(let x=l+13;x<r-5;x+=6) {
      box(c,color[1],x,e+4,3,2);
      box(c,color[2],x+1,e+4,1,1);
    }
    // Steep slate roof. The upper edges only carry snow where it can settle.
    const tipY=t-2, rightX=r+5, rightY=e+3, leftX=l-6;
    chimney(c,p+d+3,Math.max(2,t-9),25,color);
    shape(c,ink,[[p-1,tipY],[p+d,tipY-5],[rightX+d,rightY-8],[rightX,rightY+2]]);
    shape(c,color[4],[[p,tipY+1],[p+d,tipY-4],[rightX+d-1,rightY-8],[rightX,rightY]]);
    const slopeX=rightX-p, slopeY=rightY-tipY;
    for(let row=1;row<10;row++){
      const u=row/10;
      const tx=p+u*slopeX,ty=tipY+u*slopeY;
      line(c, row%2?"#5a5365":"#685e6c",tx+2,ty,tx+d-1,ty-6);
      const off=row%2?5:10;
      for(let j=off;j<d-2;j+=9)
        line(c,ink,tx+j-2,ty-Math.round(j*.29)-2,tx+j,ty-Math.round(j*.29));
    }
    shape(c,snowShade,[[p-3,tipY+1],[p+d,tipY-6],[p+d+8,tipY+4],[p+d+1,tipY+7],[p+12,tipY+9],[p+11,tipY+13],[p+6,tipY+10]]);
    shape(c,snow,[[p-2,tipY],[p+d,tipY-6],[p+d+6,tipY+1],[p+10,tipY+6],[p+8,tipY+9],[p+3,tipY+5]]);
    line(c,snowLight,p,tipY,p+d-1,tipY-5,2);
    const stripY=tipY+slopeY*.57, stripX=p+slopeX*.57;
    line(c,snowShade,stripX+4,stripY+2,stripX+d-2,stripY-4,2);
    line(c,snow,stripX+5,stripY+1,stripX+d-2,stripY-5,2);
    // Snow lip, icicles, ornaments and eave brackets.
    line(c,ink,leftX,e+5,p-1,tipY+1,4);
    line(c,ink,p-1,tipY+1,rightX,rightY+1,3);
    line(c,snowShade,leftX,e+2,p-1,tipY,4);
    line(c,snow,leftX,e,p-1,tipY-2,4);
    line(c,snowLight,leftX,e,p-1,tipY-2,2);
    line(c,snowShade,p+1,tipY+2,rightX,rightY-1,2);
    line(c,snow,p,tipY,rightX,rightY-2,2);
    line(c,snowShade,rightX,rightY-1,rightX+d-1,rightY-8,3);
    line(c,snow,rightX,rightY-2,rightX+d-1,rightY-9,2);
    for(let j=3;j<d;j+=4) {
      const iy=rightY-Math.round(j*.34);
      const drop=2+Math.floor(rng()*5);
      box(c,"#82afb8",rightX+j,iy,1,drop);
      box(c,"#beded2",rightX+j,iy,1,Math.max(1,drop-2));
    }
    box(c,snowShade,leftX+1,e+4,2,4);
    box(c,snowLight,leftX+1,e+4,1,3);
    // Winter clutter along the sill gives every doorway a different silhouette.
    const propX=l+6, ground=floor-1;
    if(s===0||s===3){
      box(c,ink,propX,ground-6,16,7);
      box(c,"#816064",propX+1,ground-5,14,4);
      line(c,"#af8877",propX+2,ground-5,propX+7,ground-2);
      line(c,"#af8877",propX+13,ground-5,propX+8,ground-2);
      box(c,snowShade,propX-1,ground-7,17,2);
      box(c,snow,propX,ground-7,10,1);
      if(s===3){
        box(c,ink,propX+4,ground-13,9,6);
        box(c,"#ac745e",propX+5,ground-12,7,4);
        box(c,"#ebbe7c",propX+8,ground-13,2,5);
      }
    }else if(s===1||s===4){
      for(let i=0;i<2;i++){
        const sx=propX+2+i*4, reach=12+i*3;
        line(c,ink,sx,ground,sx+4,ground-reach,3);
        line(c,i?"#bd7968":"#8ea5a0",sx+1,ground-1,sx+5,ground-reach,1);
        box(c,"#e4b485",sx+3,ground-7,2,2);
      }
    }else{
      box(c,ink,propX,ground-7,10,8);
      box(c,"#82635f",propX+1,ground-6,8,6);
      box(c,"#4c4e5d",propX+1,ground-4,8,1);
      box(c,snow,propX+1,ground-8,8,2);
    }
    for (let k=0;k<3;k++) {
      const x = l+3+Math.floor(rng()*(r-l-4)), n=4+Math.floor(rng()*6);
      box(c,snowShade,x,floor-3,n,2);
      box(c,snow,x+1,floor-4,n-2,2);
    }
    houseCache.set(key,canvas);
    return canvas;
  }

  export function pine(seed: number): HTMLCanvasElement {
    const cached=pineCache.get(seed);
    if(cached) return cached;
    const rng=random(seed+491), h=62+Math.floor(rng()*8), w=39;
    const canvas=surface(w,h), c=canvas.getContext("2d")!;
    const mid=18+Math.floor(rng()*4);
    box(c,ink,mid-2,h-18,5,17);
    box(c,"#755c61",mid,h-12,2,10);
    box(c,"#c3bdad",mid+1,h-7,1,5);
    for(let i=4;i>=0;i--) {
      const y=2+i*9, x=mid+(i%2?1:0), len=Math.round(5+i*3.3), low=y+13+i;
      const silhouette:Point[]=[[x,y],[x+2,y+6],[x+len-2,low-4],[x+len,low-2],
        [x+len-4,low-2],[x+len-2,low+1],[x+3,low-1],[x+2,low+3],[x-2,low],
        [x-len+1,low+3],[x-len+4,low-1],[x-len,low]];
      shape(c,"#253345",silhouette);
      shape(c,"#35606a",[[x,y+1],[x+1,y+7],[x+len-3,low-4],[x+5,low-4],
        [x+1,low],[x-2,low-2],[x-len+3,low+1],[x-len+5,low-3],[x-len+1,low-2]]);
      shape(c,"#729fa5",[[x,y],[x+2,y+7],[x+len-3,low-5],[x+5,low-6],[x+2,low-4],
        [x+1,low-7],[x-3,low-4],[x-len+4,low-1],[x-len+5,low-4]]);
      shape(c,i%2?snow:"#a1c5c0",[[x,y],[x+1,y+6],[x+5,low-7],[x+1,low-8],
        [x-2,low-6],[x-3,low-6],[x-len+3,low-2],[x-3,y+7]]);
      if(i>1) line(c,"#d6e1cd",x-5,low-6,x-len+4,low-2);
    }
    pineCache.set(seed,canvas);
    return canvas;
  }

  export function lamp(): HTMLCanvasElement {
    if(lightSprite) return lightSprite;
    const canvas=surface(26,54), c=canvas.getContext("2d")!;
    box(c,ink,6,5,4,46); box(c,"#536473",6,6,2,44);
    box(c,"#95a8a5",6,7,1,41);
    box(c,deep,4,48,8,4); box(c,"#8ca8ac",4,48,7,1);
    box(c,ink,3,52,10,2); box(c,snow,3,51,8,1);
    line(c,ink,7,5,13,2,3); line(c,ink,13,2,20,4,3);
    line(c,"#92a2a5",7,5,14,2,1); line(c,"#92a2a5",14,2,21,4,1);
    line(c,trim,9,13,15,6,2); box(c,ink,19,6,2,6);
    const glow=c.createRadialGradient(19,19,1,19,19,9);
    glow.addColorStop(0,"rgba(255,178,91,.58)"); glow.addColorStop(1,"rgba(255,169,74,0)");
    c.fillStyle=glow; c.fillRect(10,10,16,19);
    shape(c,ink,[[19,10],[25,14],[24,23],[20,27],[15,23],[14,14]]);
    shape(c,"#bb785a",[[15,15],[24,15],[22,22],[20,24],[17,22]]);
    shape(c,"#ffd07a",[[16,15],[23,15],[22,21],[20,23],[17,21]]);
    box(c,"#ffecaa",17,16,2,5); box(c,"#956656",20,16,1,6);
    box(c,snow,16,13,7,1); box(c,ink,17,24,6,2);
    lightSprite=canvas;
    return canvas;
  }
}
