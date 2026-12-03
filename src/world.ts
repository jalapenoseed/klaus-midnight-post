namespace Post {
  export type Surface = {left:number,right:number,level:number,kind:'quay'|'bridge'|'crate'|'awning'|'roof',seed:number};
  export type Stop = {x:number,base:number,seed:number,style:number,kid:string,kind:'letter'|'gift',note:string,thanks:string,high:boolean,done:boolean};
  export type Stamp = {x:number,y:number,taken:boolean};
  export type Level = {n:number,name:string,ground:Surface[],perches:Surface[],stops:Stop[],stamps:Stamp[],pads:Pad[],blocks:Block[],enemies:Enemy[],length:number};
  export type Particle={x:number,y:number,z:number,vx:number,vy:number,vz:number,life:number,full:number,color:string,size:number};
  export type Flight={x:number,y:number,z:number,tx:number,ty:number,tz:number,t:number,duration:number,stop:Stop};
  export const names=['Frostwharf','Tinsmith Steps','Northlight Ridge'];
  export const residents = [
    ['Astrid','A letter from the mainland','She kept the envelope too.'],
    ['Finn','A small wooden fox','He sets it on the windowsill.'],
    ['Márgu','A note wrapped in blue thread','She waves with both mittens.'],
    ['Oskar','A red toy sailboat','He names it the Midnight Post.'],
    ['Liv','A letter sealed with a star','The last light stays on.'],
    ['Nils','A wooden spinning top','It spins across the table.'],
    ['Ingrid','A letter for the twins','Two faces appear in the glass.'],
    ['Edda','A little tin songbird','She whistles back at the bell.'],
    ['Lars','A letter from his sister','He reads it twice.'],
    ['Freja','A hand-carved reindeer','She holds it up to the moon.'],
    ['Aila','A bright green scarf','She wraps it around her chin.'],
    ['Birger','A letter with a pressed leaf','He opens it by candlelight.'],
    ['Elsa','A tiny paint box','She paints the snow purple.'],
    ['Otto','A letter folded like a boat','He lets it sail across the sill.'],
    ['Signe','A pair of wooden skates','She tries them on at once.']
  ];
  export function surfaceAt(level:Level,x:number){return level.ground.find(g=>x>=g.left&&x<=g.right);}
  export function target(s:Stop){
    const img=WinterTown.house(s.seed,s.style,s.done),w=WinterTown.windowPoint(s.seed,s.style);
    if(s.high){const roof=WinterTown.roofProfile(s.seed,s.style);return {x:s.x+roof.peakX-img.width/2,y:s.base+(img.height-(roof.eave-5)),z:24};}
    return {x:s.x+w.x-img.width/2,y:s.base+img.height-2-w.y,z:24};
  }
  export const samplePeriod=.18;
  export const finishX=(level:Level)=>level.length-51;
  export class Run {
    level:Level; x=8; y=0; speed=0; vy=0; facing=1; onGround=true; coyote=.1; buffer=0; jumpHeld=false; throwPose=0; lives=3; elapsed=0; falls=0; active=false; checkpoint=8; flight:Flight|null=null; particles:Particle[]=[]; finished=false;
    age=0; boost=0; stun=0; invincible=0; bonus=0; tossBuffer=0; splits:number[]=[]; path:number[]=[]; rival:number[]=[]; hits=0;
    onDelivery:(s:Stop)=>void=()=>{}; onFinish:()=>void=()=>{}; onFall:(reset:boolean)=>void=()=>{}; onHit:()=>void=()=>{}; onBlock:()=>void=()=>{};
    constructor(n:number,public hard=false){this.level=buildCourse(n,hard);this.y=this.level.ground[0].level;this.sample();}
    get delivered(){return this.level.stops.filter(s=>s.done).length;}
    get stampCount(){return this.bonus+this.level.stamps.filter(s=>s.taken).length;}
    get next(){return this.level.stops.find(s=>!s.done);}
    nearest(){let result:Stop|undefined;for(const s of this.level.stops)if(!s.done&&(!result||Math.abs(s.x-this.x)<Math.abs(result.x-this.x)))result=s;return result;}
    canSend(s=this.nearest()){
      if(!s||s.done||this.flight||this.finished)return false;
      const p=target(s);
      return Math.abs(this.x-p.x)<76 && Math.abs(this.y+26-p.y)<(s.high?43:58);
    }
    jump(){this.buffer=.145;this.jumpHeld=true;this.active=true;}
    releaseJump(){this.jumpHeld=false;if(this.vy>143)this.vy=143;}
    private sample(){while(this.path.length<1800&&this.path.length*samplePeriod<=this.elapsed+0.000001)this.path.push(packPoint(this.x,this.y));}
    wait(seconds:number){if(this.active&&!this.finished){this.elapsed+=seconds;this.sample();}}
    send(){
      if(this.finished)return false;
      this.tossBuffer=.32;return this.tryToss();
    }
    private tryToss(){
      const s=this.nearest();if(!s||!this.canSend(s))return false;
      const p=target(s);this.tossBuffer=0;this.facing=p.x>=this.x?1:-1;this.throwPose=.23;
      this.flight={x:this.x+this.facing*8,y:this.y+27,z:0,tx:p.x,ty:p.y,tz:p.z,t:0,duration:.31,stop:s};WinterAudio.play('throw');return true;
    }
    burst(x:number,y:number,z:number,colors:string[],amount:number,force:number){
      for(let i=0;i<amount;i++){const life=.35+Math.random()*.48;this.particles.push({x,y,z,vx:(Math.random()-.5)*force,vy:12+Math.random()*force,vz:(Math.random()-.5)*25,life,full:life,color:colors[i%colors.length],size:i%4===0?2:1});}
    }
    private breakIce(b:Block){b.broken=true;this.burst(b.x,b.y+12,0,['#b8eced','#89bbdf','#f4f2cb'],14,58);WinterAudio.play('land');}
    step(dt:number,dir:number){
      if(this.finished)return;
      if(dir)this.active=true;
      if(this.active){this.elapsed+=dt;this.age+=dt;}
      this.boost=Math.max(0,this.boost-dt);this.stun=Math.max(0,this.stun-dt);this.invincible=Math.max(0,this.invincible-dt);
      this.throwPose=Math.max(0,this.throwPose-dt);this.coyote=this.onGround?.10:Math.max(0,this.coyote-dt);this.buffer=Math.max(0,this.buffer-dt);
      const pad=this.level.pads.find(p=>Math.abs(p.x-this.x)<21&&Math.abs(p.y-this.y)<3&&this.onGround);
      if(pad?.kind==='boost'&&dir>0){
        if(this.boost<.1){this.burst(this.x,this.y+4,0,['#ffa85d','#fff095'],9,40);WinterAudio.play('stamp');}
        this.boost=1.35;
      }
      if(this.buffer>0&&this.coyote>0&&this.stun<=0){
        const sprung=pad?.kind==='spring';this.vy=sprung?420:(this.jumpHeld?312:160);this.onGround=false;this.coyote=0;this.buffer=0;
        this.burst(this.x,this.y,0,sprung?['#72f1ce','#ffdfa4']:['#99b8ce','#e8ecdf'],sprung?15:5,sprung?62:22);WinterAudio.play('jump');
      }
      const oldY=this.y,oldX=this.x,grounded=this.onGround;
      if(this.stun<=0){
        const targetSpeed=dir*(this.boost>0&&dir>0?305:204);
        const accel=this.onGround?(dir?830:1330):(dir?620:220);
        this.speed+=Ink.clamp(targetSpeed-this.speed,-accel*dt,accel*dt);
        if(dir)this.facing=dir>0?1:-1;
      }
      this.x=Ink.clamp(this.x+this.speed*dt,-40,this.level.length-6);
      const head=27,half=5;
      for(const b of this.level.blocks){
        b.bump=Math.max(0,b.bump-dt);
        if(b.broken||this.y>=b.y+21.6||this.y+head<=b.y+.4)continue;
        if(this.x+half>b.x-11&&this.x-half<b.x+11){
          if(b.kind==='ice'&&this.boost>0&&Math.abs(this.speed)>205){this.breakIce(b);continue;}
          if(oldX+half<=b.x-11+.1){this.x=b.x-11-half;this.speed=0;}
          else if(oldX-half>=b.x+11-.1){this.x=b.x+11+half;this.speed=0;}
        }
      }
      this.vy-=705*dt;this.y+=this.vy*dt;this.onGround=false;
      for(const b of this.level.blocks){
        if(b.broken||this.x+half<=b.x-11+.05||this.x-half>=b.x+11-.05)continue;
        if(this.vy>0&&oldY+head<=b.y+.5&&this.y+head>=b.y){
          if(b.kind==='ice'){this.breakIce(b);continue;}
          if(b.kind==='stamp'&&!b.spent){b.spent=true;b.bump=.22;this.bonus++;this.burst(b.x,b.y+25,0,['#ffe28b','#fb9571'],15,70);WinterAudio.play('stamp');this.onBlock();}
          this.y=b.y-head;this.vy=0;
        }
      }
      if(this.vy<=0){
        let floor=-Infinity;
        for(const s of this.level.ground)if(this.x+3>=s.left&&this.x-3<=s.right&&oldY>=s.level-1.5&&this.y<=s.level)floor=Math.max(floor,s.level);
        for(const s of this.level.perches)if(this.x+3>=s.left&&this.x-3<=s.right&&oldY>=s.level-1.5&&this.y<=s.level)floor=Math.max(floor,s.level);
        for(const b of this.level.blocks)if(!b.broken&&Math.abs(this.x-b.x)<15.95&&oldY>=b.y+21.5&&this.y<=b.y+22)floor=Math.max(floor,b.y+22);
        if(floor>-Infinity){this.y=floor;this.vy=0;this.onGround=true;if(!grounded&&oldY-floor>.45){this.burst(this.x,floor,0,['#bbdadb','#f5eada'],5,22);WinterAudio.play('land');}}
      }
      for(const e of this.level.enemies){
        if(e.down)continue;const phase=this.age*e.rate+e.phase;e.x=e.home+Math.sin(phase)*e.range;e.facing=Math.cos(phase)>=0?1:-1;
        if(!this.active||this.invincible>0||Math.abs(this.x-e.x)>13||this.y>e.y+17||this.y+head<e.y)continue;
        if(oldY>=e.y+14&&this.vy<=0){e.down=true;this.y=e.y+17;this.vy=this.jumpHeld?260:178;this.onGround=false;this.coyote=0;this.burst(e.x,e.y+9,0,['#f2b876','#e9ddca'],12,47);WinterAudio.play('jump');}
        else {this.hits++;this.invincible=1.4;this.stun=.23;this.boost=0;this.speed=this.x<e.x?-96:96;this.vy=127;this.onGround=false;this.wait(1);this.burst(this.x,this.y+14,0,['#fd9387','#ffe3a5'],12,42);WinterAudio.play('fall');this.onHit();}
      }
      for(const stamp of this.level.stamps)if(!stamp.taken&&Math.abs(stamp.x-this.x)<13&&Math.abs(stamp.y-this.y-21)<23){stamp.taken=true;this.burst(stamp.x,stamp.y,0,['#ffe298','#ffa959','#fff4c5'],10,40);WinterAudio.play('stamp');}
      if(this.y< -85){
        this.lives=this.lives<=1?3:this.lives-1;this.falls++;this.wait(2);this.x=this.checkpoint;this.y=surfaceAt(this.level,this.x)?.level??0;
        this.speed=this.vy=this.boost=this.stun=this.buffer=0;this.invincible=1.35;this.onGround=true;this.onFall(false);WinterAudio.play('fall');
      }
      if(this.tossBuffer>0){this.tossBuffer-=dt;this.tryToss();}
      if(this.flight){const f=this.flight;f.t+=dt;if(f.t>=f.duration){this.flight=null;f.stop.done=true;this.checkpoint=Math.max(this.checkpoint,f.stop.x);this.splits[this.level.stops.indexOf(f.stop)]=Math.round(this.elapsed*1000);
        this.burst(f.tx,f.ty,f.tz,['#fff0b8','#fcad70','#79f4d5'],22,62);WinterAudio.play('deliver');this.onDelivery(f.stop);}}
      this.sample();
      if(this.delivered===this.level.stops.length&&this.x>=finishX(this.level)){this.finished=true;this.onFinish();}
      this.particles=this.particles.filter(p=>{p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.z+=p.vz*dt;p.vy-=100*dt;return p.life>0;});
    }
  }
  export function packPoint(x:number,y:number){return ((Math.round(x)+64)<<8)|Ink.clamp(Math.round((y+96)/2),0,255);}
  export function unpackPoint(v:number){return {x:(v>>>8)-64,y:(v&255)*2-96};}
}
