namespace Ink {
  export const alphabet: Record<string,string> = {
    A:"0e11111f111111",B:"1e11111e11111e",C:"0f10101010100f",D:"1e11111111111e",E:"1f10101e10101f",F:"1f10101e101010",G:"0f10101311110f",H:"1111111f111111",I:"1f04040404041f",J:"0702020212120c",K:"11121418141211",L:"1010101010101f",M:"111b1515111111",N:"11191915131311",O:"0e11111111110e",P:"1e11111e101010",Q:"0e11111115120d",R:"1e11111e141211",S:"0f10100e01011e",T:"1f040404040404",U:"1111111111110e",V:"11111111110a04",W:"1111111515150a",X:"11110a040a1111",Y:"11110a04040404",Z:"1f01020408101f",
    "0":"0e11131519110e","1":"040c040404040e","2":"0e11010204081f","3":"1e01010e01011e","4":"02060a121f0202","5":"1f10101e01011e","6":"0e10101e11110e","7":"1f010204080808","8":"0e11110e11110e","9":"0e11110f01010e","/":"01020204080810","-":"0000001f000000","!":"04040404040004",".":"00000000000004","'":"04040800000000"," ":"00000000000000"
  };
  export function print(c:CanvasRenderingContext2D, str:string,x:number,y:number,color:string,scale=1,heavy=false) {
    c.fillStyle=color;
    for(const ch of str.toUpperCase()){
      const matrix=alphabet[ch]||alphabet[" "];
      for(let row=0;row<7;row++){
        const bits=parseInt(matrix.substring(row*2,row*2+2),16);
        for(let col=0;col<5;col++) if(bits&(16>>col)) c.fillRect(x+col*scale,y+row*scale,scale+(heavy?1:0),scale);
      }
      x+=6*scale+(heavy?1:0);
    }
  }
  export function lettering(canvas:HTMLCanvasElement,str:string,scale=2){
    const extra=scale>=4;
    canvas.width=str.length*(scale*6+(extra?1:0));canvas.height=scale*7+(extra?3:1);
    const c=canvas.getContext('2d')!;
    if(extra) print(c,str,0,3,'#ab755f',scale,true);
    print(c,str,0,0,'#fbefcf',scale,extra);
  }
  export function canvas(w:number,h:number){const a=document.createElement('canvas');a.width=w;a.height=h;return a;}
  export function random(seed:number){let a=seed|0;return ()=>{a|=0;a=a+0x6D2B79F5|0;let t=Math.imul(a^a>>>15,1|a);t=t+Math.imul(t^t>>>7,61|t)^t;return ((t^t>>>14)>>>0)/4294967296;};}
  export function poly(c:CanvasRenderingContext2D,p:number[][],color:string){c.fillStyle=color;c.beginPath();p.forEach(([x,y],i)=>i?c.lineTo(Math.round(x),Math.round(y)):c.moveTo(Math.round(x),Math.round(y)));c.closePath();c.fill();}
  export function line(c:CanvasRenderingContext2D,x:number,y:number,ex:number,ey:number,col:string,size=1){c.fillStyle=col;const n=Math.max(1,Math.ceil(Math.max(Math.abs(ex-x),Math.abs(ey-y))));for(let i=0;i<=n;i++)c.fillRect(Math.round(x+(ex-x)*i/n),Math.round(y+(ey-y)*i/n),size,size);}
  export const clamp=(x:number,l:number,h:number)=>Math.max(l,Math.min(h,x));
}
