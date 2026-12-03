/** Postal time-trial scenery. Draw every sprite at its bottom-center ground anchor. */
namespace RaceArt {
  type Point = [number, number];
  const cache = new Map<string, HTMLCanvasElement>();
  const ink = '#23233b', plum = '#483447', shadow = '#514553';
  const timber = '#84605e', copper = '#b97760', brass = '#d59560', gold = '#f7c77c';
  const iron = '#46586a', steel = '#718390', ice = '#95bac1', snow = '#d8e3d2';
  const mint = '#8cf2ce', bright = '#e5ffe4', brick = '#985f60', red = '#df7774';

  class Plate {
    readonly image = document.createElement('canvas');
    readonly c: CanvasRenderingContext2D;
    constructor(w:number,h:number) {
      this.image.width=w; this.image.height=h; this.c=this.image.getContext('2d')!;
    }
    rect(x:number,y:number,w:number,h:number,fill:string) {
      this.c.fillStyle=fill; this.c.fillRect(Math.round(x),Math.round(y),Math.round(w),Math.round(h));
    }
    line(x:number,y:number,ex:number,ey:number,color:string,thick=1) {
      const n=Math.max(1,Math.ceil(Math.max(Math.abs(ex-x),Math.abs(ey-y))));
      for(let i=0;i<=n;i++) this.rect(x+(ex-x)*i/n,y+(ey-y)*i/n,thick,thick,color);
    }
    poly(p:Point[],color:string) {
      const top=Math.min(...p.map(a=>a[1])),bottom=Math.max(...p.map(a=>a[1]));
      for(let y=top;y<bottom;y++) {
        const cuts:number[]=[],scan=y+.5;
        p.forEach((a,i)=>{
          const b=p[(i+1)%p.length];
          if((a[1]<=scan&&b[1]>scan)||(b[1]<=scan&&a[1]>scan))
            cuts.push(a[0]+(scan-a[1])*(b[0]-a[0])/(b[1]-a[1]));
        });
        cuts.sort((a,b)=>a-b);
        for(let i=0;i<cuts.length;i+=2) {
          const x=Math.ceil(cuts[i]-.5);
          this.rect(x,y,Math.ceil(cuts[i+1]-.5)-x,1,color);
        }
      }
    }
    oval(x:number,y:number,rx:number,ry:number,color:string) {
      for(let j=-ry;j<=ry;j++){
        const half=Math.floor(rx*Math.sqrt(Math.max(0,1-(j*j)/(ry*ry))));
        this.rect(x-half,y+j,2*half+1,1,color);
      }
    }
    outlined(x:number,y:number,w:number,h:number,body:string) {
      this.rect(x,y,w,h,ink);this.rect(x+1,y+1,w-2,h-2,body);
    }
    brace(x:number,y:number,ex:number,ey:number) {
      this.line(x,y,ex,ey,ink,4);this.line(x+1,y+1,ex+1,ey+1,timber,2);
      this.line(x+1,y,ex+1,ey,copper);
    }
  }

  function bake(key:string,w:number,h:number,paint:(p:Plate)=>void) {
    let image=cache.get(key);
    if(!image){const plate=new Plate(w,h);paint(plate);image=plate.image;cache.set(key,image);}
    return image;
  }

  export function gate(n:number,finish:boolean,open:boolean):HTMLCanvasElement {
    const district=Math.abs(Math.trunc(n))%3;
    return bake('gate'+district+finish+open,48,65,p=>{
      const cloth=[red,'#e0a969','#a99cdb'][district];
      p.oval(23,63,10,1,ink);p.outlined(19,58,9,6,iron);
      p.outlined(21,7,5,52,brass);p.rect(22,9,1,49,gold);
      for(let y=26;y<=54;y+=9){p.rect(21,y,5,2,plum);p.rect(22,y,3,1,copper);}
      p.poly([[17,5],[21,2],[23,0],[26,4],[30,5],[25,8],[23,11],[20,7]],ink);
      p.poly([[19,5],[23,2],[27,5],[23,8]],open?mint:gold);
      p.rect(22,3,2,2,bright);
      const flag:Point[]=[[24,9],[32,7],[39,8],[47,6],[46,24],[38,26],[32,24],[25,26]];
      p.poly(flag,ink);
      for(let x=26;x<=44;x++) {
        const top=x<31?10: x<36?9: x<40?10:9;
        const bottom=top+13;
        p.rect(x,top,1,13,finish?'#dfdbbc':cloth);
        if(finish) for(let y=top;y<bottom;y++) {
          if((Math.floor((x-26)/4)+Math.floor((y-top)/4))%2===0)p.rect(x,y,1,1,plum);
        }
        p.rect(x,bottom,1,1,finish?steel:copper);
      }
      if(!finish) {
        p.poly([[28,12],[36,12],[36,10],[43,15],[36,21],[36,18],[28,18]],ink);
        p.poly([[29,13],[37,13],[37,12],[41,15],[37,18],[37,17],[29,17]],snow);
      }
      p.outlined(14,32,15,11,plum);
      p.rect(16,34,10,5,finish&&!open?'#995b62':'#407d77');
      if(open||!finish){p.line(18,36,20,38,mint);p.line(20,38,24,34,mint);}
      else {p.rect(19,34,4,1,gold);p.rect(18,35,1,2,gold);p.rect(23,35,1,2,gold);p.rect(18,37,6,3,brass);}
      p.rect(18,58,10,1,snow);p.rect(20,62,6,1,steel);
    });
  }

  export function pad(kind:'boost'|'spring',active:boolean,t:number):HTMLCanvasElement {
    const phase=Math.floor(Math.max(0,t)*7)%4;
    return bake('pad'+kind+active+phase,38,12,p=>{
      if(kind==='boost'){
        p.poly([[0,8],[5,3],[32,3],[38,7],[36,11],[3,12]],ink);
        p.poly([[2,8],[6,4],[31,4],[36,7],[32,9],[5,10]],active?brass:timber);
        for(let k=0;k<4;k++){
          const x=6+k*7;
          p.poly([[x,5],[x+3,5],[x+6,7],[x+3,9],[x,9],[x+3,7]],k===phase?bright:gold);
        }
        p.rect(6,10,25,1,iron);
        for(let x=8;x<=29;x+=7)p.rect(x,10,2,1,copper);
      }else {
        const top=active?1+phase%2:3;
        p.outlined(4,9,30,3,steel);
        for(const x of [9,21]){
          p.line(x,top+3,x+6,7,ink,2);p.line(x+6,7,x+1,9,ink,2);
          p.line(x,top+3,x+6,7,copper);p.line(x+6,7,x+1,9,gold);
        }
        p.poly([[2,top+2],[5,top],[32,top],[36,top+2],[33,top+4],[4,top+4]],ink);
        p.rect(5,top+1,27,2,active?mint:'#69c5af');p.rect(8,top,21,1,bright);
        for(const x of [8,17,26])p.rect(x,top+2,3,1,'#388d89');
      }
    });
  }

  function crane(p:Plate) {
    // The return legs and the diagonal truss enclose open night sky.
    p.brace(25,67,20,131);p.brace(54,67,64,130);
    p.brace(27,77,58,121);p.brace(54,78,24,121);
    p.brace(25,96,58,96);
    p.outlined(15,128,18,6,iron);p.outlined(56,127,17,7,iron);
    p.rect(17,127,13,2,snow);p.rect(58,126,11,2,ice);
    p.poly([[9,56],[32,48],[53,49],[66,64],[62,72],[10,73]],ink);
    p.poly([[13,56],[33,51],[52,51],[61,61],[13,65]],'#797380');
    p.outlined(14,57,36,12,iron);
    for(let x=16;x<46;x+=6){p.rect(x,60,4,4,'#6c959c');p.rect(x,60,2,2,ice);}
    p.rect(13,68,47,2,brass);p.rect(13,71,48,1,steel);
    p.brace(43,56,77,11);p.brace(43,55,112,29);p.brace(75,11,115,28);
    p.line(77,11,115,28,ice);p.line(44,55,76,12,snow);
    for(let j=0;j<4;j++){
      const x=54+j*11,y=51-j*4;
      p.line(x,y,x+3,y-9,iron,2);p.line(x+3,y-9,x+10,y-4,steel);
    }
    p.line(79,12,36,49,iron);p.line(77,13,30,48,steel);
    p.oval(114,30,5,5,ink);p.oval(114,30,3,3,brass);p.rect(113,29,2,2,plum);
    p.line(112,33,111,75,iron);p.line(116,33,115,75,steel);
    p.outlined(108,74,10,5,copper);p.line(111,79,111,82,brass,2);p.line(112,83,116,81,brass);
    p.line(112,83,98,94,steel);p.line(113,83,125,93,steel);
    p.outlined(96,93,33,21,timber);p.rect(98,95,28,2,brass);
    p.line(98,110,124,96,copper,2);p.line(99,98,124,110,copper,2);
    p.rect(100,94,3,18,iron);p.rect(121,94,3,18,iron);p.rect(98,92,27,2,snow);
    for(const x of [27,50]){p.rect(x,74,2,3,gold);p.rect(x,97,2,2,brass);}
    p.rect(73,10,7,2,mint);
  }

  function gear(p:Plate,x:number,y:number,r:number) {
    for(let k=0;k<10;k++){
      const a=k*Math.PI/5,xx=x+Math.cos(a)*r,yy=y+Math.sin(a)*r;
      p.rect(xx-2,yy-2,5,5,ink);p.rect(xx-1,yy-1,3,3,brass);
    }
    p.oval(x,y,r,r,ink);p.oval(x,y,r-2,r-2,copper);p.oval(x,y,r-4,r-4,plum);
    for(let k=0;k<6;k++){const a=k*Math.PI/3;p.line(x,y,x+Math.cos(a)*(r-3),y+Math.sin(a)*(r-3),brass,2);}
    p.oval(x,y,3,3,iron);p.rect(x-1,y-1,2,2,gold);
  }

  function forge(p:Plate) {
    p.poly([[14,133],[16,69],[39,62],[82,65],[98,76],[105,133]],ink);
    p.poly([[17,130],[18,71],[37,66],[78,68],[81,130]],'#815762');
    p.poly([[80,69],[95,78],[101,131],[82,131]],shadow);
    for(let y=74;y<130;y+=7) {
      p.rect(19,y,59,1,'#694d58');
      for(let x=21+(y%2)*6;x<76;x+=12)p.rect(x,y+1,1,5,'#a16d68');
    }
    // Tapered, banded brick stack with an ember-lit lip.
    p.poly([[56,68],[61,14],[82,14],[89,68]],ink);
    p.poly([[60,65],[64,16],[77,16],[80,65]],brick);
    p.poly([[77,16],[81,16],[85,65],[80,65]],'#704e59');
    for(let y=20;y<64;y+=5){p.rect(63,y,16,1,'#774e55');p.rect(64+(y%3)*4,y+1,1,3,copper);}
    for(const y of [20,41,60]) {p.rect(60-(y>40?2:0),y,25+(y>40?2:0),3,iron);p.rect(62,y,19,1,steel);}
    p.outlined(58,10,27,8,'#7d5f65');p.rect(60,11,23,2,brass);p.rect(62,10,18,1,gold);
    p.poly([[12,68],[35,56],[80,61],[98,74],[97,79],[15,75]],ink);
    p.poly([[14,68],[36,58],[80,63],[92,72],[72,70],[50,66],[32,69],[18,71]],ice);
    p.poly([[15,67],[36,57],[80,62],[88,68],[64,65],[47,63],[33,66]],snow);
    p.outlined(21,87,20,33,plum);p.outlined(24,90,14,23,copper);
    p.rect(25,92,11,15,gold);p.rect(28,91,2,21,timber);p.rect(24,101,13,2,timber);
    p.outlined(58,107,19,25,iron);p.rect(63,112,10,13,'#4f6873');
    gear(p,57,88,14);gear(p,77,102,9);
    p.oval(89,89,4,4,ink);p.oval(89,89,2,2,mint);
    p.outlined(9,129,97,6,iron);p.rect(12,128,85,2,snow);
  }

  function observatory(p:Plate) {
    p.poly([[18,134],[30,108],[85,102],[112,132],[110,136],[16,136]],ink);
    p.poly([[20,131],[31,111],[83,106],[106,130],[94,129],[81,124],[65,130],[53,122],[38,128]],steel);
    p.poly([[23,122],[33,108],[84,103],[98,119],[83,117],[75,121],[64,117],[56,123],[47,118],[37,123]],snow);
    p.poly([[32,107],[35,73],[78,65],[92,75],[94,107],[65,115]],ink);
    p.poly([[36,105],[38,76],[71,73],[70,110]],'#76738a');
    p.poly([[73,72],[88,76],[90,104],[73,110]],'#4f516b');
    for(const x of [41,53,65,78]) {
      const y=x===78?81:79;
      p.outlined(x,y,7,15,plum);p.rect(x+1,y+1,5,10,'#75c5be');p.rect(x+1,y+2,2,6,bright);
      p.rect(x,y+8,7,1,steel);
    }
    p.outlined(48,97,11,11,iron);p.rect(51,98,5,2,brass);
    p.poly([[26,71],[29,57],[36,45],[47,36],[61,32],[73,34],[84,42],[91,53],[96,68],[88,76],[63,80],[38,78]],ink);
    p.poly([[29,68],[32,57],[39,46],[49,38],[61,35],[72,37],[83,45],[89,56],[92,68],[79,72],[57,73],[38,72]],'#518d98');
    p.poly([[32,62],[38,48],[50,39],[60,37],[51,49],[45,65]],'#7ec9bd');
    p.poly([[58,69],[62,51],[66,37],[73,40],[73,53],[75,69]],'#76bab5');
    p.poly([[81,68],[79,48],[86,52],[89,59],[91,66]],'#6d9caa');
    for(const rib of [[[59,36],[48,49],[42,70]],[[66,36],[61,52],[59,72]],[[72,38],[76,53],[78,70]]] as Point[][]) {
      for(let i=1;i<rib.length;i++){const a=rib[i-1],b=rib[i];p.line(a[0],a[1],b[0],b[1],iron,2);p.line(a[0],a[1],b[0],b[1],ice);}
    }
    p.line(30,60,89,57,iron,2);
    p.poly([[27,69],[57,73],[92,68],[94,71],[76,75],[55,76],[29,73]],brass);
    p.rect(60,28,8,7,iron);p.rect(62,19,3,14,copper);
    p.line(63,23,80,18,brass);p.poly([[78,17],[89,12],[86,19],[91,21],[79,21]],mint);
    p.rect(62,16,2,3,gold);
    // Slender instrument tube and brass collar project against the night sky.
    p.line(79,48,100,29,ink,7);p.line(80,48,102,30,iron,4);
    p.line(81,46,101,28,ice,2);p.line(98,28,105,34,brass,3);
    p.line(101,25,108,32,ink,3);p.line(102,26,107,31,mint,2);
  }

  export function landmark(n:number):HTMLCanvasElement {
    const district=Math.abs(Math.trunc(n))%3;
    return bake('landmark'+district,136,136,[crane,forge,observatory][district]);
  }

  export function enemy(kind:'goose'|'toy'|'snowball',t:number,facing:number):HTMLCanvasElement {
    const phase=Math.floor(Math.max(0,t)*(kind==='snowball'?12:8))%6, flipped=facing<0;
    return bake('enemy'+kind+phase+flipped,26,23,p=>{
      if(flipped){p.c.translate(26,0);p.c.scale(-1,1);}
      const step=[-2,0,2,2,0,-2][phase],bob=phase===0||phase===3?0:1;
      if(kind==='goose'){
        for(const [hip,dx] of [[10,step],[14,-step]]){
          p.line(hip,16,hip+dx,20,ink,2);p.line(hip+dx,20,hip+dx+3,20,brass,2);
          p.rect(hip+dx,21,5,1,ink);
        }
        p.poly([[0,9+bob],[6,11+bob],[13,10+bob],[16,8+bob],[16,3+bob],[19,0+bob],[23,2+bob],[22,9+bob],[19,11+bob],[18,16+bob],[13,19+bob],[6,18+bob],[3,15+bob]],ink);
        p.poly([[2,11+bob],[7,13+bob],[13,11+bob],[17,9+bob],[18,4+bob],[19,2+bob],[22,3+bob],[21,8+bob],[18,11+bob],[17,15+bob],[12,17+bob],[7,17+bob],[4,14+bob]],snow);
        p.poly([[4,12+bob],[9,11+bob],[14,12+bob],[12,14+bob],[7,16+bob]],ice);
        p.line(6,12+bob,10,13+bob,bright);
        p.rect(19,4+bob,3,1,ink);p.rect(21,5+bob,1,1,red);
        p.poly([[22,5+bob],[25,6+bob],[26,8+bob],[21,8+bob]],brass);
        p.line(16,9+bob,20,10+bob,red,2);p.line(15,10+bob,13,13+bob,red,2);
      }else if(kind==='toy'){
        p.oval(8-step,19,4,3,ink);p.oval(17+step,19,4,3,ink);
        p.rect(7-step,18,2,2,copper);p.rect(16+step,18,2,2,brass);
        p.line(2,8+bob,8,12+bob,brass,2);
        p.oval(3,6+bob,2,2,brass);p.oval(2,10+bob,2,2,copper);
        p.rect(3,6+bob,1,1,ink);p.rect(2,10+bob,1,1,ink);
        p.outlined(7,9+bob,13,8,'#a85055');
        p.rect(8,10+bob,4,4,red);p.rect(14,11+bob,2,2,gold);
        p.rect(10,16+bob,9,2,iron);
        p.outlined(10,3+bob,11,7,'#697d89');p.rect(12,5+bob,8,3,gold);
        p.line(15,5+bob,18,6+bob,ink);p.rect(18,6+bob,1,1,'#ff9b72');
        p.rect(9,3+bob,15,2,ink);p.rect(11,1+bob,8,2,plum);p.rect(12,1+bob,5,1,red);
        p.line(18,11+bob,22,12+step+bob,ink,2);p.rect(21,11+step+bob,3,3,brass);
      }else{
        p.oval(13,12,10,10,ink);p.oval(13,12,9,9,ice);p.oval(12,10,7,7,snow);
        p.poly([[5,10],[7,5],[12,3],[16,4],[12,6],[10,9]],bright);
        // The spiral and embedded flakes rotate while the upper-left light stays fixed.
        for(let i=0;i<5;i++){
          const a=phase*Math.PI/3+i*1.25, r=i<2?4:7;
          const x=13+Math.cos(a)*r,y=12+Math.sin(a)*r;
          p.rect(x,y,i%2?2:3,1,i%2?steel:'#80a6b3');
          p.rect(x+1,y+1,1,1,ice);
        }
        p.rect(2,13,2,1,snow);p.rect(1,18,2,1,ice);p.rect(3,20,2,1,bright);
      }
    });
  }

  export function block(kind:'crate'|'stamp'|'ice',spent:boolean):HTMLCanvasElement {
    return bake('block'+kind+spent,22,22,p=>{
      p.outlined(0,0,22,22,spent?shadow:kind==='ice'?'#52899d':timber);
      if(kind==='ice'){
        p.poly([[1,1],[20,1],[20,5],[14,4],[10,6],[6,4],[1,5]],spent?steel:snow);
        p.poly([[2,14],[12,4],[17,4],[3,19]],spent?'#586775':'#91cbd1');
        p.poly([[11,19],[19,11],[20,14],[16,19]],spent?iron:'#76b1c2');
        p.line(2,19,18,19,spent?iron:steel);
        p.line(10,6,12,9,iron);p.line(12,9,10,12,iron);p.line(12,9,15,9,iron);
        return;
      }
      p.outlined(3,3,16,16,spent?shadow:kind==='crate'?copper:brass);
      if(kind==='crate') {
        for(const x of [7,12,16])p.rect(x,4,1,14,spent?plum:timber);
        p.line(4,15,15,4,plum,3);p.line(4,15,16,3,spent?timber:brass,2);
        p.line(4,4,15,15,spent?iron:timber,3);p.line(5,4,16,15,spent?timber:brass);
      }else if(!spent){
        p.rect(4,4,13,13,'#dba45f');p.outlined(5,6,12,10,plum);
        p.rect(6,7,10,8,snow);p.line(6,7,11,11,copper);p.line(11,11,15,7,copper);
        p.rect(10,10,3,3,red);p.rect(11,10,1,1,gold);
      }else{
        p.rect(6,9,9,4,plum);p.rect(7,12,7,1,steel);
      }
      for(const [x,y] of [[2,2],[18,2],[2,18],[18,18]]) {
        p.rect(x,y,2,2,plum);p.rect(x,y,1,1,spent?steel:gold);
      }
      p.rect(2,1,17,1,spent?steel:kind==='crate'?snow:gold);p.rect(2,20,17,1,plum);
    });
  }
}
