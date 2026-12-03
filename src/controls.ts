namespace Controls {
  export type Mode='keyboard'|'mouse'|'controller'|'touch';
  export type Binding=readonly [input:string,action:string];
  export const bindings:Record<Mode,readonly Binding[]>={
    keyboard:[['← / → or A / D','Move'],['Space','Jump'],['E','Deliver'],['R','Retry']],
    mouse:[['Point left / right','Move'],['Left click','Jump'],['Right click','Deliver']],
    controller:[['D-pad / stick','Move'],['A / ×','Jump'],['RT / R2','Deliver'],['Y / △','Retry']],
    touch:[['◀ / ▶','Move'],['Jump','Tap or hold'],['Deliver','Toss mail']]
  };
  export function initial(value:unknown):Mode{
    if(value==='mouse'||value==='keyboard'||value==='controller'||value==='touch')return value;
    return matchMedia('(pointer:coarse)').matches||navigator.maxTouchPoints>0&&!matchMedia('(any-pointer:fine)').matches?'touch':'keyboard';
  }

  const special:Record<string,string>={ShiftLeft:'Left Shift',ShiftRight:'Right Shift',Enter:'Enter',NumpadEnter:'Num Enter',Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'",BracketLeft:'[',BracketRight:']',Backslash:'\\\\',Minus:'−',Equal:'='};
  export function bindingName(code:unknown):string{
    if(typeof code!=='string'||['KeyA','KeyD','KeyH','KeyL','KeyM','KeyP','KeyR','KeyW','KeyZ'].includes(code))return '';
    if(/^Key[A-Z]$/.test(code))return code.slice(3);
    if(/^Digit[0-9]$/.test(code))return code.slice(5);
    if(/^Numpad[0-9]$/.test(code))return 'Num '+code.slice(6);
    return Object.prototype.hasOwnProperty.call(special,code)?special[code]:'';
  }

  export class Pad {
    index=-1;
    status='Connect a controller and press a button';
    private prior:boolean[]=[];
    private neutral=false;
    private lastNav=0;
    direction=0;
    reset(){this.neutral=false;this.direction=0;this.lastNav=0;}
    poll(now:number,menu:boolean,handle:(action:string)=>void){
      let pads:(Gamepad|null)[]=[];
      let unavailable='Connect a controller and press a button';
      try{
        if(typeof navigator.getGamepads==='function')pads=Array.from(navigator.getGamepads());
        else unavailable='Controller input unavailable here';
      }catch{unavailable='Allow controller access or open in your browser';}
      const supported=(p:Gamepad|null):p is Gamepad=>!!p&&p.connected&&p.mapping==='standard';
      const pad=pads.find(p=>supported(p)&&p.index===this.index)??pads.find(supported);
      if(!pad){
        const lost=this.index!==-1;
        this.index=-1;this.prior=[];this.reset();this.status=pads.some(p=>p?.connected)?'Use a standard-mapped controller':unavailable;
        if(lost)handle('disconnect');return;
      }
      this.status='Controller connected';
      const down=pad.buttons.map(b=>b.pressed||b.value>.52);
      const horizontal=(Number(!!down[15])-Number(!!down[14]))||(Math.abs(pad.axes[0]||0)>.28?Math.sign(pad.axes[0]):0);
      const vertical=(Number(!!down[13])-Number(!!down[12]))||(Math.abs(pad.axes[1]||0)>.5?Math.sign(pad.axes[1]):0);
      if(pad.index!==this.index){this.index=pad.index;this.reset();}
      const previous=this.prior;this.prior=down;
      if(!this.neutral){
        if(!down.some(Boolean)&&horizontal===0&&(!menu||vertical===0))this.neutral=true;
        this.direction=0;return;
      }
      const press=(i:number)=>!!down[i]&&!previous[i];
      this.direction=menu?0:horizontal;
      if(menu){
        if(press(1)||press(9)){handle('back');return;}
        if(press(0)){handle('confirm');return;}
        const nav=vertical||horizontal;
        if(nav&&now>=this.lastNav){handle(nav>0?'next':'previous');this.lastNav=now+.23;}
        if(!nav)this.lastNav=0;
        return;
      }
      if(press(9)){handle('pause');return;}if(press(3)){handle('retry');return;}
      if(press(0))handle('jump');if(!down[0]&&previous[0])handle('release');if(press(7))handle('deliver');
    }
  }
}
