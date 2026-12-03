namespace Post {
  type V=[number,number,number];
  type Screen={x:number,y:number,s:number,d:number};
  const rigs=[[0,.19,.34,.76,.10],[.57,.69,.36,.70,.46]];
  const tileCache=new Map<string,HTMLCanvasElement>();
  const variants=['#614756','#785762','#886674','#49394a','#9a7983'];
  function texture(seed:number,kind:string):HTMLCanvasElement{
    const key=kind+(seed%11);if(tileCache.has(key))return tileCache.get(key)!;
    const a=Ink.canvas(40,kind==='side'?50:64),c=a.getContext('2d')!,r=Ink.random(seed%11+203);
    if(kind==='side'){
      c.fillStyle='#3e344b';c.fillRect(0,0,40,50);
      let row=0;
      for(let y=2;y<50;y+=8){for(let x=-(row%2)*7;x<40;){const wide=9+Math.floor(r()*8);
        const col=variants[Math.floor(r()*variants.length)];Ink.poly(c,[[x+1,y+1],[x+wide-3,y],[x+wide-1,y+2],[x+wide-2,y+6],[x+2,y+7],[x,y+4]],col);
        c.fillStyle='#a08390';c.fillRect(x+3,y+1,Math.max(1,wide-8),1);x+=wide;}row++;}
      c.fillStyle='#354254';c.fillRect(0,0,40,5);
      for(let x=0;x<40;x+=2){const n=1+Math.floor(r()*5);c.fillStyle='#73a2ae';c.fillRect(x,1,2,n+2);c.fillStyle='#c0ddda';c.fillRect(x,0,2,n);}
      c.fillStyle='#d4e7d8';c.fillRect(0,0,40,2);
    }else if(kind==='wood'){
      c.fillStyle='#826d76';c.fillRect(0,0,40,64);
      for(let x=0;x<40;x+=8){c.fillStyle='#453f53';c.fillRect(x,0,1,64);c.fillStyle='#bfa69e';c.fillRect(x+1,0,1,64);for(let n=0;n<9;n++){c.fillStyle=r()>.5?'#625769':'#a78a8e';c.fillRect(x+2+r()*4,r()*61,1,r()*7+1);}}
      for(let n=0;n<17;n++){const x=r()*44-4,y=r()*62;Ink.poly(c,[[x,y],[x+7,y-2],[x+13,y],[x+9,y+3],[x+2,y+4]],r()>.5?'#b4cbd1':'#d4ddd5');}
      c.fillStyle='#e3e7d7';c.fillRect(0,60,40,4);
    }else {
      c.fillStyle='#b6cfd0';c.fillRect(0,0,40,64);
      for(let i=0;i<54;i++){const x=Math.floor(r()*40),y=Math.floor(r()*64),l=1+Math.floor(r()*8);c.fillStyle=['#bdcfd1','#d1ded5','#92b4c0','#e2e6d7','#a6c1c7'][i%5];c.fillRect(x,y,l,1);if(i%5===0)c.fillRect(x+2,y-1,l/2,1);}
      for(let i=0;i<3;i++){let x=r()*35,y=r()*60;Ink.line(c,x,y,x+3,y-2,'#769ba8');}
      c.fillStyle='#e0e5d6';c.fillRect(0,60,40,4);
    }
    tileCache.set(key,a);return a;
  }
  // Each horizontal sprite slice has its own elevation and world-space footprint.
  type Slice={image:HTMLCanvasElement,offset:number};
  const stacks=new Map<string,Slice[]>();
  function cargo(type:'barrel'|'box',seed:number){
    const key=type+(seed%3);if(stacks.has(key))return stacks.get(key)!;
    const slices:Slice[]=[],height=type==='barrel'?16:14;
    for(let y=0;y<height;y++){
      const w=type==='barrel'?16:20,d=14,a=Ink.canvas(w,d),c=a.getContext('2d')!;
      if(type==='barrel'){
        const rad=y===0||y===height-1?5.8:7;
        for(let j=0;j<d;j++)for(let i=0;i<w;i++)if(((i-7.5)/rad)**2+((j-6.5)/(rad*.88))**2<=1){
          c.fillStyle=y===height-1?['#c4c7ba','#ccd8c9','#e0e5d3'][(i+j*3)%3]:[3,4,11,12].includes(y)?['#42495c','#8995a0'][i%7===0?1:0]:['#503e46','#85615f','#aa7970','#644c54'][(Math.floor(i/3)+seed)%4];c.fillRect(i,j,1,1);}
      }else{
        c.fillStyle=y===height-1?'#d3dcca':'#483b4c';c.fillRect(0,0,w,d);
        c.fillStyle=y===height-1?'#e7e8d8':'#886659';c.fillRect(1,1,w-2,d-2);
        if(y<height-1){for(let i=2;i<w;i+=4){c.fillStyle='#b3876c';c.fillRect(i,0,1,d);}c.fillStyle='#cc9a75';c.fillRect(y+2,0,2,d);}
        else {c.fillStyle='#b7c6c1';c.fillRect(2,2,3,8);c.fillRect(3,4,12,1);}
      }slices.push({image:a,offset:y});
    }stacks.set(key,slices);return slices;
  }
  export class Painter {
    c:CanvasRenderingContext2D; w=600;h=320; view=0;rig=[...rigs[0]];tracking=8;time=0;
    private cy=1;private sy=0;private cp=1;private sp=0;
    constructor(public canvas:HTMLCanvasElement){this.c=canvas.getContext('2d',{alpha:false})!;}
    size(){
      const r=this.canvas.getBoundingClientRect();
      const portraitHeight=r.width>0&&r.width<r.height*.94?Math.min(620,r.height*305/r.width):0;
      const h=Math.round(Math.max(portraitHeight,Ink.clamp(r.height*.67,268,356))),w=Math.max(150,Math.round(h*r.width/Math.max(1,r.height)));
      if(this.canvas.width!==w||this.canvas.height!==h){this.canvas.width=this.w=w;this.canvas.height=this.h=h;this.c.imageSmoothingEnabled=false;}
    }
    point(x:number,y:number,z:number):Screen{
      const dx=x-this.tracking, depth=dx*this.sy+z*this.cy;
      const d=depth*this.cp-y*this.sp, scale=335/Math.max(112,335+d*this.rig[4]);
      return {x:this.w*this.rig[2]+(dx*this.cy-z*this.sy)*scale,y:this.h*this.rig[3]-(depth*this.sp+y*this.cp)*scale,s:scale,d};
    }
    private poly(vertices:V[],color:string){Ink.poly(this.c,vertices.map(v=>{const p=this.point(...v);return [p.x,p.y];}),color);}
    private line(a:V,b:V,col:string,sz=1){const p=this.point(...a),q=this.point(...b);Ink.line(this.c,p.x,p.y,q.x,q.y,col,sz);}
    private face(img:HTMLCanvasElement,a:V,b:V,d:V,alpha=1){
      const p=this.point(...a),q=this.point(...b),r=this.point(...d),c=this.c;
      if(Math.max(p.x,q.x,r.x)<-55||Math.min(p.x,q.x,r.x)>this.w+55)return;
      const last=this.point(b[0]+d[0]-a[0],b[1]+d[1]-a[1],b[2]+d[2]-a[2]);
      const warped=Math.abs(last.x-q.x-r.x+p.x)+Math.abs(last.y-q.y-r.y+p.y)>1.25;
      const drawTriangle=(a:Screen,b:Screen,d:Screen,opposite:boolean)=>{
        c.save();c.globalAlpha*=alpha;
        if(warped){c.beginPath();c.moveTo(a.x,a.y);c.lineTo(b.x,b.y);c.lineTo(d.x,d.y);c.closePath();c.clip();}
        c.transform((b.x-a.x)/img.width,(b.y-a.y)/img.width,(d.x-a.x)/img.height,(d.y-a.y)/img.height,a.x,a.y);
        if(opposite){c.translate(img.width,img.height);c.scale(-1,-1);}
        c.drawImage(img,0,0);c.restore();
      };
      drawTriangle(p,q,r,false);
      if(warped)drawTriangle(last,r,q,true);
    }
    private halo(x:number,y:number,r:number,color:string){
      const key='halo'+color;let img=tileCache.get(key);
      if(!img){img=Ink.canvas(64,64);const k=img.getContext('2d')!,g=k.createRadialGradient(32,32,0,32,32,32);g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');k.fillStyle=g;k.fillRect(0,0,64,64);tileCache.set(key,img);}
      this.c.drawImage(img,Math.round(x-r),Math.round(y-r),r*2,r*2);
    }
    private sprite(img:HTMLCanvasElement,x:number,y:number,z:number,size=1,flatten=1){
      const p=this.point(x,y,z),w=img.width*p.s*size,h=img.height*p.s*size*flatten;
      this.c.drawImage(img,Math.round(p.x-w/2),Math.round(p.y-h),Math.round(w),Math.round(h));
    }
    private strip(x:number,end:number,y:number,far:number,near:number,seed:number,bridge:boolean){
      this.poly([[x,y,far],[end,y,far],[end,y,near],[x,y,near]],bridge?'#89757b':'#c2d7d3');
      this.face(texture(seed,bridge?'wood':'snow'),[x,y,far],[end+.5,y,far],[x,y,near]);
      if(bridge){
        this.poly([[x,y,near],[end,y,near],[end,y-7,near],[x,y-7,near]],'#5f4c58');
        this.line([x,y-2,near],[end,y-2,near],'#bb9b90',1);
        const px=x+4;
        this.poly([[px,y-6,near],[px+5,y-6,near],[px+3,y-49,near],[px-1,y-49,near]],'#4a4151');
        this.line([px+1,y-8,near],[px,y-43,near],'#927a7f',1);
        this.line([x+2,y-31,near],[end-2,y-8,near],'#675562',3);
      }else{
        this.poly([[x,y,near],[end,y,near],[end,y-48,near],[x,y-48,near]],'#584957');
        this.face(texture(seed,'side'),[x,y,near],[end+.5,y,near],[x,y-48,near]);
      }
    }
    private terrain(g:Surface){
      const bounds=[g.left,g.right],start=Math.max(bounds[0],Math.floor((this.tracking-780)/40)*40),end=Math.min(bounds[1],this.tracking+1550);
      for(let x=end;x>start;){const a=Math.max(start,Math.floor((x-.02)/40)*40);
        this.strip(a,x,g.level,74,-25,g.seed+Math.abs(Math.floor(x/40)),g.kind==='bridge');x=a;}
      const x=g.left;
      if(this.sy>.15)this.poly([[x,g.level,74],[x,g.level,-25],[x,g.level-47,-25],[x,g.level-47,74]],g.kind==='bridge'?'#5f5666':'#75606c');
    }
    private tree(x:number,y:number,z:number,seed:number,sz:number){
      const p=this.point(x,y,z);if(p.x< -50||p.x>this.w+50)return;
      const top=Ink.clamp((this.rig[1]-.7)/.8,0,1);
      this.sprite(WinterTown.pine(seed),x,y,z,sz,1-top*.56);
    }
    private house(x:number,base:number,z:number,seed:number,style:number,lit:boolean,stop?:Stop,scale=1){
      const img=WinterTown.house(seed,style,lit),roof=WinterTown.roofProfile(seed,style);
      const l=x-img.width/2*scale,h=(img.height-2)*scale,end=l+img.width*scale;
      const left=l+roof.left*scale,right=l+roof.right*scale,peak=l+roof.peakX*scale;
      const e=base+h-roof.eave*scale,r=base+h-roof.ridge*scale,back=z+39*scale;
      const pt=this.point(x,base,z);if(pt.x< -160||pt.x>this.w+160)return;
      const c=this.c;
      if(this.sy>.06||this.sp>.27){
        this.poly([[left,base,z],[left,base,back],[left,e,back],[left,e,z]],'#53485d');
        for(let j=3;j<e-base;j+=6)this.line([left,base+j,z],[left,base+j,back],'#736276');
        for(const depth of [z+8*scale,z+23*scale]){
          const wy=base+23*scale,ww=8*scale,wh=13*scale;
          this.poly([[left,wy,depth],[left,wy,depth+ww],[left,wy+wh,depth+ww],[left,wy+wh,depth]],'#eab377');
          this.line([left,wy-1,depth-1],[left,wy-1,depth+ww+1],'#d6d7c5',2);
          this.line([left,wy,depth+ww/2],[left,wy+wh,depth+ww/2],'#62495a');
        }
      }
      this.face(img,[l,base+h,z],[end,base+h,z],[l,base-2*scale,z]);
      if(this.rig[1]>.22||this.sy>.06){
        const alpha=Ink.clamp((this.rig[1]-.19)*5+this.sy,0,1);c.save();c.globalAlpha=alpha;
        this.poly([[right,e,z],[right,e,back],[peak,r,back],[peak,r,z]],'#8da6b7');
        this.poly([[left,e,z],[peak,r,z],[peak,r,back],[left,e,back]],'#c9d8d3');
        for(let j=1;j<9;j++){const f=j/10;this.line([left+(peak-left)*f,e+(r-e)*f,z+2],[left+(peak-left)*f,e+(r-e)*f,back-3],j%3===0?'#a6bdc2':'#c2d0cf');}
        for(let row=0;row<4;row++)for(let j=0;j<4;j++){
          const f=.12+row*.22,xx=left+(peak-left)*f,yy=e+(r-e)*f,zz=z+4+j*8+(row%2)*3;
          this.line([xx,yy+.5,zz],[xx+(peak-left)*.06,yy+(r-e)*.06,zz+2],row%2?'#94acba':'#a6bbc5');
        }
        this.line([peak,r,z],[peak,r,back],'#f0ead7',2);
        const cx=left+(peak-left)*.63,cz=back-14,cy=e+(r-e)*.63;
        this.poly([[cx,cy,cz],[cx+6,cy+5,cz],[cx+6,cy+15,cz],[cx,cy+15,cz]],'#77555a');
        this.poly([[cx,cy,cz],[cx,cy,cz+6],[cx,cy+15,cz+6],[cx,cy+15,cz]],'#594858');
        this.poly([[cx-1,cy+15,cz-1],[cx+7,cy+15,cz-1],[cx+7,cy+15,cz+7],[cx-1,cy+15,cz+7]],'#e3d9c4');
        this.poly([[cx+1,cy+15.3,cz+1],[cx+5,cy+15.3,cz+1],[cx+5,cy+15.3,cz+5],[cx+1,cy+15.3,cz+5]],'#504454');
        c.restore();
      }
      if(stop){
        const q=target(stop),p=this.point(q.x,q.y,q.z),farTop=Ink.clamp((this.rig[1]-.95)*2,0,1);
        if(stop.high&&farTop<.8){c.fillStyle='#433647';c.fillRect(Math.round(p.x)-5,Math.round(p.y)-6,11,11);c.fillStyle=lit?'#ffd794':'#c08e67';c.fillRect(Math.round(p.x)-3,Math.round(p.y)-5,7,8);c.fillStyle='#6c5157';c.fillRect(Math.round(p.x),Math.round(p.y)-5,1,8);}
        if(!stop.done){
          const k=Math.sin(this.time*2.9)*1.6;this.halo(p.x,p.y,17*p.s,'#ffbc6142');
          // A small floating dispatch marker stays visible above the projected roof.
          const mark=this.point(q.x,q.y+19+farTop*42,q.z-1);
          const mx=Math.round(mark.x),my=Math.round(mark.y+k);
          this.halo(mx,my,16,'#4ae8d54a');
          Ink.poly(c,[[mx-9,my-6],[mx+9,my-6],[mx+9,my+4],[mx+2,my+4],[mx,my+7],[mx-2,my+4],[mx-9,my+4]],'#172f43');
          c.fillStyle='#83f3d5';c.fillRect(mx-6,my-4,12,6);Ink.line(c,mx-6,my-4,mx,my,'#387a80');Ink.line(c,mx,my,mx+5,my-4,'#387a80');
        }else this.halo(p.x,p.y,23*p.s,'#ffc66d55');
        if(this.rig[1]<1.15){
          const chimney=this.point(x+img.width*.23,base+img.height*.86,z+5);
          for(let i=0;i<4;i++){const f=(this.time*.23+i*.25)%1;
            c.fillStyle='rgba(202,190,202,'+((1-f)*.23)+')';
            c.fillRect(Math.round(chimney.x-f*10+Math.sin(f*6)*2),Math.round(chimney.y-f*20),2+f*5,1+f*2);}
        }
      }
    }
    private pile(x:number,y:number,z:number,kind:'barrel'|'box',seed:number){
      const layers=cargo(kind,seed),w=layers[0].image.width,l=layers[0].image.height;
      for(const s of layers){const h=y+s.offset;this.face(s.image,[x-w/2,h,z-l/2],[x+w/2,h,z-l/2],[x-w/2,h,z+l/2]);}
    }
    private skiff(x:number,z:number,seed:number){
      const t=this.time,b=-42+Math.sin(t+seed)*.55;
      const rim:V[]=[[x-29,b+5,z],[x-18,b,z-7],[x+12,b,z-7],[x+28,b+6,z],[x+17,b,z+6],[x-16,b,z+7]];
      this.poly(rim,'#b08b81');
      this.poly([[x-25,b+4,z],[x-16,b+1,z-5],[x+12,b+1,z-5],[x+23,b+4,z],[x+13,b+1,z+4],[x-14,b+1,z+5]],'#4a4658');
      this.poly([[x-29,b+5,z],[x-18,b,z-7],[x+12,b,z-7],[x+28,b+6,z],[x+16,b-6,z-4],[x-17,b-6,z-4]],'#6c4857');
      this.line([x-17,b-2,z-7],[x+13,b-2,z-7],'#d7a478');
      for(const xx of [x-9,x+5])this.line([xx,b+1,z-5],[xx,b+1,z+4],'#c4a288',2);
      this.line([x-12,b+2,z-5],[x+7,b+2,z+7],'#dcbc90');
    }
    private waterfront(g:Surface){
      const b=g.level;
      for(let x=g.left+18,i=0;x<g.right-8;x+=78,i++){
        const z=-27;
        this.line([x,b-4,z],[x+1,-43,z],'#453b4c',4);this.line([x+1,b-5,z],[x+2,-40,z],'#927475');
        for(const y of [b-10,b-19])this.line([x-1,y,z],[x+4,y,z],'#b4a499');
        if(i%3===0){
          const m=this.point(x+10,b-14,z-1),r=4*m.s,c=this.c;
          c.strokeStyle='#573d53';c.lineWidth=3*m.s;c.beginPath();c.arc(m.x,m.y,r,0,Math.PI*2);c.stroke();
          c.strokeStyle='#e47f74';c.lineWidth=2*m.s;c.stroke();c.fillStyle='#ffe2b4';c.fillRect(m.x-r-1,m.y-1,2*m.s,2*m.s);c.fillRect(m.x+r-1,m.y-1,2*m.s,2*m.s);
        }
        if(i%3===1&&x+48<g.right){let last:V=[x,b-8,z-1];for(let j=1;j<=8;j++){const u=j/8,next:V=[x+u*48,b-8-Math.sin(u*Math.PI)*8,z-1];this.line(last,next,'#bc9c83');last=next;}}
      }
    }
    private coast(run:Run,visibility:number){
      if(visibility<=.002)return;
      const c=this.c,first=Math.floor((this.tracking-750)/90)*90;
      c.save();c.globalAlpha=visibility;
      for(let x=first+2160;x>=first;x-=90){
        const height=-14,edge=(t:number)=>152+Math.sin(t*.016+run.level.n)*19+Math.sin(t*.04)*7;
        const left=edge(x),right=edge(x+90);
        this.poly([[x,height,left],[x+90,height,right],[x+90,height,750],[x,height,750]],'#8ba8b1');
        this.poly([[x,height,left],[x+90,height,right],[x+90,height-19,right],[x,height-19,left]],'#667a8e');
        this.line([x,height,left],[x+90,height,right],'#c0d2ce',2);
        const rand=Ink.random(x+9000);for(let k=0;k<7;k++){const xx=x+rand()*85,z=edge(xx)+10+rand()*120;this.tree(xx,height,z,Math.floor(rand()*12),.72+rand()*.68);}
      }c.restore();
    }
    private raceBlock(b:Block){
      const l=b.x-11,r=b.x+11,h=b.y+Math.sin(b.bump/.22*Math.PI)*3,near=-7,far=8,top=h+22;
      const colors=b.kind==='ice'?['#c8f5ee','#6aaabf','#91cfdb']:b.kind==='stamp'&&!b.spent?['#ffe4a3','#ad765c','#d8ae72']:['#b09079','#69505a','#917164'];
      this.poly([[l,h,near],[l,h,far],[l,top,far],[l,top,near]],colors[1]);
      this.poly([[l,top,near],[r,top,near],[r,top,far],[l,top,far]],colors[0]);
      for(const xx of [l+4,l+17])this.line([xx,top,near],[xx,top,far],colors[2]);
      this.face(RaceArt.block(b.kind,b.spent),[l,top,near],[r,top,near],[l,h,near]);
    }
    private ghost(run:Run,time:number){
      const u=run.elapsed/samplePeriod,i=Math.floor(u);if(i>=run.rival.length)return;
      const a=unpackPoint(run.rival[i]),b=unpackPoint(run.rival[Math.min(i+1,run.rival.length-1)]),f=Math.abs(a.x-b.x)>120?0:u-i;
      const x=a.x+(b.x-a.x)*f,y=a.y+(b.y-a.y)*f,p=this.point(x,y+19,3);
      const c=this.c,charView=this.rig[1]>1.1?1:this.rig[0]>.96?2:0;
      c.save();c.globalAlpha=.45;this.sprite(WinterCast.jesper(time,Math.abs(b.y-a.y)>3?'jump':'run',b.x<a.x?-1:1,charView),x,y,3,.99,charView===1?.73:1);c.restore();
      this.halo(p.x,p.y,11,'#76e7f052');
    }
    private perch(s:Surface,base:number){
      if(s.kind==='crate'){this.pile(s.left+8,base,0,'box',s.seed);this.pile(s.right-8,base,0,'box',s.seed+1);}
      const far=11,near=-4,l=s.left,r=s.right,h=s.level;
      for(const x of [l+2,r-4]){this.line([x,base,near+2],[x,h,near+2],'#4a3a4a',3);this.line([x+1,base+2,near+2],[x+1,h,near+2],'#9b756a');}
      this.line([l+2,base+1,near+2],[r-3,h-3,near+2],'#765c5f',2);
      this.poly([[l,h,far],[r,h,far],[r,h,near],[l,h,near]],'#d7e4d8');this.poly([[l,h,near],[r,h,near],[r,h-5,near],[l,h-5,near]],s.kind==='roof'?'#7d5163':'#8b6c67');this.line([l,h,near],[r,h,near],'#f0ead9',2);
    }
    private sign(x:number,base:number,z:number,name:string){
      const a=this.point(x,base,z),c=this.c;const tall=(1-this.sp*.46)*a.s;
      const w=name.length*4+13,h=14;const X=Math.round(a.x),Y=Math.round(a.y-27*tall);
      c.fillStyle='#463746';c.fillRect(X-1,Y+4,4,Math.round(25*tall));c.fillStyle='#987771';c.fillRect(X,Y+5,1,Math.round(21*tall));
      c.fillStyle='#372e43';c.fillRect(X-w/2-1,Y-1,w+2,h+2);c.fillStyle='#72515b';c.fillRect(X-w/2,Y,w,h);c.fillStyle='#d8dad0';c.fillRect(X-w/2,Y,w,2);
      c.save();c.translate(Math.round(X-w/2+3),Y+5);c.scale(.7,.85);Ink.print(c,name,0,0,'#ffdf9e');c.restore();
    }
    draw(run:Run,dt:number,time:number){
      this.size();this.time=time;const c=this.c,w=this.w,h=this.h;
      const targetRig=rigs[this.view];for(let i=0;i<5;i++)this.rig[i]+=(targetRig[i]-this.rig[i])*(1-Math.exp(-dt*4.4));
      const lookAhead=Ink.clamp(run.speed*.20,-33,59)*(1-this.rig[0]*.47);
      this.tracking+=(run.x+lookAhead-this.tracking)*(1-Math.exp(-dt*8.5));
      this.cy=Math.cos(this.rig[0]);this.sy=Math.sin(this.rig[0]);this.cp=Math.cos(this.rig[1]);this.sp=Math.sin(this.rig[1]);
      c.imageSmoothingEnabled=false;WinterSky.draw(c,w,h,this.tracking,time,Ink.clamp((this.rig[1]-.18)/1.3,0,1));
      const overhead=Ink.clamp((this.rig[1]-.46)/.8,0,1);
      const seaBlend=Ink.clamp((this.rig[1]-.2)/.45+this.sy*.35,0,1);
      if(seaBlend>0){
        const horizon=Math.max(0,Math.floor(this.h*this.rig[3]-335*Math.tan(this.rig[1])/Math.max(.1,this.rig[4])));
        const g=c.createLinearGradient(0,horizon,0,Math.max(horizon+1,h));
        g.addColorStop(0,'#48667f');g.addColorStop(.52,'#385d77');g.addColorStop(1,'#304e66');
        c.save();c.globalAlpha=seaBlend;c.fillStyle=g;c.fillRect(0,horizon,w,h-horizon);c.restore();
      }
      this.coast(run,Ink.clamp((this.rig[1]-.22)/.45+this.sy*.36,0,1));
      // Reflected ice floes shift through actual world coordinates in every camera rig.
      for(let i=-12;i<44;i++){const X=Math.floor(this.tracking/37)*37+i*37;for(const Z of [-108,113,185]){
        const p=this.point(X+Math.sin(X)*21,-43,Z+Math.sin(X*3.4+Z)*27);if(p.x<0||p.x>w||p.y<0||p.y>h)continue;c.fillStyle=overhead>.5?'#53788c':'#7890a5';c.fillRect(Math.round(p.x),Math.round(p.y),Math.round(p.s*8),1);
      }}
      const L=run.level;
      const nearGround=L.ground.filter(g=>g.right>=this.tracking-750&&g.left<=this.tracking+1500);
      for(const g of [...nearGround].reverse())this.terrain(g);
      for(const g of nearGround)if(g.kind==='quay')this.waterfront(g);
      const queue:{d:number,fn:()=>void}[]=[];
      const add=(x:number,z:number,fn:()=>void)=>{if(x<this.tracking-760||x>this.tracking+1500)return;const screen=this.point(x,0,z);if(screen.x< -180||screen.x>w+180)return;queue.push({d:(x-this.tracking)*this.sy+z*this.cy,fn});};
      for(const g of nearGround){
        for(let x=Math.ceil(g.left/69)*69;x<g.right;x+=69){
          const k=x/69+31+L.n*5;
          if(k%3!==1)add(x,62,()=>this.tree(x,g.level,62,k%23,.65+(k%6)*.12));
          if(k%4===2&&Math.abs(x)>60)add(x,52,()=>this.house(x,g.level,52,122+k,k%5,false,undefined,.72+(k%3)*.06));
          if(k%3===0)add(x+20,12,()=>{const lamp=WinterTown.lamp();this.sprite(lamp,x+20,g.level,12,.9,1-overhead*.37);const p=this.point(x+25,g.level+32,12);this.halo(p.x,p.y,16,'#ffb36635');});
        }
        for(let x=g.left+24,i=0;x<g.right;x+=78,i++){
          if(i%3===1)add(x,18,()=>{this.pile(x,g.level,18,'barrel',g.seed);this.pile(x+11,g.level,22,'box',g.seed+1);});
          if(i%3===0)add(x,-20,()=>{this.line([x,g.level,-19],[x,g.level+8,-19],'#594751',3);this.line([x,g.level+8,-19],[x+1,g.level+8,-19],'#d8ded1',3);});
        }
      }
      for(let i=0;i<L.ground.length;i++){const g=L.ground[i];const sx=i===0?-128:g.left+48;add(sx,-51,()=>this.skiff(sx,-51,g.seed));}
      for(const x of courses[L.n].scenery)add(x,65,()=>this.sprite(RaceArt.landmark(L.n),x,(surfaceAt(L,x)?.level??-7),65,.89,1-overhead*.41));
      L.stops.forEach(s=>add(s.x,24,()=>this.house(s.x,s.base,24,s.seed,s.style,s.done,s)));
      for(const s of L.perches)add((s.left+s.right)/2,3,()=>this.perch(s,surfaceAt(L,(s.left+s.right)/2)?.level??0));
      for(const [x,end] of [[4,false],[finishX(L),true]] as const)add(x,8,()=>{
        const floor=surfaceAt(L,x)?.level??0;
        this.sprite(RaceArt.gate(L.n,end,!end||run.delivered===5),x,floor,8,1,1-overhead*.38);
        this.line([x,floor,-15],[x,floor,11],end&&run.delivered===5?'#96f5d7':'#f6d59e',2);
      });
      for(const b of L.blocks)if(!b.broken)add(b.x,-3,()=>this.raceBlock(b));
      for(const p of L.pads)add(p.x,1,()=>{
        const glow=p.kind==='spring'?'#68e8d04d':'#ffbc6852',q=this.point(p.x,p.y+2,0);
        this.halo(q.x,q.y,13,glow);
        this.poly([[p.x-18,p.y+.4,-6],[p.x+18,p.y+.4,-6],[p.x+18,p.y+.4,7],[p.x-18,p.y+.4,7]],p.kind==='spring'?'#7ad9c3':'#db9d59');
        this.sprite(RaceArt.pad(p.kind,Math.abs(run.x-p.x)<22&&Math.abs(run.y-p.y)<6,time),p.x,p.y,0,1,1-overhead*.45);
      });
      for(const e of L.enemies)if(!e.down)add(e.x,-1,()=>{this.sprite(RaceArt.enemy(e.kind,run.age,e.facing),e.x,e.y,-1,.96,1-overhead*.32);});
      if(run.active&&run.rival.length)add(run.x,4,()=>this.ghost(run,time));
      L.stamps.forEach((st,i)=>{if(!st.taken)add(st.x,-1,()=>{const y=st.y+Math.sin(time*2.3+i)*2,p=this.point(st.x,y,-1);this.halo(p.x,p.y,11,'#8af5de44');this.sprite(WinterCast.postage('stamp',time+i),st.x,y-5,-1,.62);});});
      add(run.x,0,()=>{
        let ground=surfaceAt(L,run.x)?.level??-48;for(const s of L.perches)if(run.x>=s.left&&run.x<=s.right&&s.level<=run.y+1)ground=Math.max(ground,s.level);
        const p=this.point(run.x,ground,0);c.fillStyle='#322f4d55';c.beginPath();c.ellipse(p.x,p.y+1,Math.max(3,10-(run.y-ground)*.07)*p.s,(2+this.sp*2)*p.s,0,0,Math.PI*2);c.fill();
        const pose=run.throwPose>0?'throw':!run.onGround?'jump':Math.abs(run.speed)>9?'run':'idle';
        const charView=this.rig[1]>1.10?1:this.rig[0]>.96?2:0;
        if(run.boost>.1&&Math.abs(run.speed)>205){for(let i=0;i<3;i++)this.line([run.x-10-i*4,run.y+8+i*4,0],[run.x-19-i*5,run.y+8+i*4,0],i%2?'#ffb864':'#ffe69c');}
        c.save();if(run.invincible>0&&Math.floor(run.age*12)%2===0)c.globalAlpha=.58;
        this.sprite(WinterCast.jesper(time,pose,run.facing,charView),run.x,run.y,0,.99,charView===1?.73:1);c.restore();
      });
      queue.sort((a,b)=>b.d-a.d).forEach(q=>q.fn());
      const f=run.flight;if(f){const u=f.t/f.duration,v=Math.sin(u*Math.PI);const x=f.x+(f.tx-f.x)*u,y=f.y+(f.ty-f.y)*u+v*32,z=f.z+(f.tz-f.z)*u,p=this.point(x,y,z);
        this.halo(p.x,p.y,13,'#ffc35e65');this.sprite(WinterCast.postage(f.stop.kind,time),x,y-6,z,.9);}
      for(const q of run.particles){const p=this.point(q.x,q.y,q.z);c.fillStyle=q.color;c.fillRect(Math.round(p.x),Math.round(p.y),q.size,q.size);}
      for(let i=0;i<52+run.level.n*18;i++){
        const speed=3+(i%8)*2.1,px=((i*79.7-time*(4+i%6)-this.tracking*(.09+(i%7)*.045)+Math.sin(i+time*.6)*5)%(w+8)+w+8)%(w+8);
        const py=(i*53.2+time*speed)%(h+8);
        c.fillStyle=i%4===0?'#d7e7dfb5':'#b7d5e178';c.fillRect(Math.floor(px),Math.floor(py),i%13===0?2:1,1);
      }
    }
  }
}
