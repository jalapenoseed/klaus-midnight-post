namespace Race {
  export interface Entry {ms:number; splits:number[]; knocks:number; falls:number; ghost:string;}
  export interface Challenge {course:number; hard:boolean; entry:Entry;}
  const key='midnight-post-raceboards-v2';
  const slot=(n:number,hard:boolean)=>n+(hard?3:0);
  const validTime=(v:unknown):v is number=>Number.isInteger(v)&&Number(v)>0&&Number(v)<=604800000;
  export function clock(ms:number){
    const ticks=Math.floor(Math.max(0,ms)/10);
    return Math.floor(ticks/6000)+':'+String(Math.floor(ticks/100)%60).padStart(2,'0')+'.'+String(ticks%100).padStart(2,'0');
  }
  export function delta(ms:number){return (ms<0?'−':'+')+(Math.abs(ms)/1000).toFixed(2);}
  export function encode(points:number[]){let raw='';for(const p of points)raw+=String.fromCharCode(p>>>16,(p>>>8)&255,p&255);return btoa(raw).replace(/\+/g,'-').replace(/\//g,'_').replace(/=+$/,'');}
  export function decode(str:string){
    if(!str||str.length>7200||str.length%4!==0||!/^[A-Za-z0-9_-]+$/.test(str))return [];
    try{const raw=atob(str.replace(/-/g,'+').replace(/_/g,'/')),out:number[]=[];for(let i=0;i<raw.length;i+=3){const p=(raw.charCodeAt(i)<<16)|(raw.charCodeAt(i+1)<<8)|raw.charCodeAt(i+2);if((p>>>8)>4050)return [];out.push(p);}return out;}catch{return [];}
  }
  function valid(v:unknown):v is Entry{
    if(!v||typeof v!=='object')return false;
    const e=v as Entry;return validTime(e.ms)&&Array.isArray(e.splits)&&e.splits.length===5&&e.splits.every(s=>validTime(s)&&s<=e.ms)&&Number.isInteger(e.falls)&&e.falls>=0&&Number.isInteger(e.knocks)&&e.knocks>=0&&typeof e.ghost==='string'&&e.ghost.length<=7200;
  }
  // Reference ghosts recorded by completing each course with ordinary movement and throws.
  export const staff:Entry[]=[
    {"ms":11100,"splits":[917,3333,5633,8417,10517],"knocks":0,"falls":0,"ghost":"AEgwAFcwAHswAJ8wANYwAQswAUMwAXswAbA9AehDAh09AlVNAoRPAqhIAtxIAxFBA0kwA4EwA7YwA-4wBCQwBFw-BIhDBKw8BNE_BPVGBRpDBUI9BXY9Ba5MBeNPBhtHBlMzBogxBsAxBvY_ByRDB0k9B21OB5JPB7ZEB9tDCAFOCCRMCE5HCINHCLtUCPNZCShUCWBdCZVuCc10CgVvCi1eClNGCoFGCrlGCvBCCyYzC14wC5MwC8sw"},
    {"ms":13317,"splits":[1450,3667,5967,9167,12767],"knocks":0,"falls":0,"ghost":"AEgwAFcwAHswAJ4wAMQwAOcwAQ0wATJFAVhIAXZYAYRjAadhAdxVAhFmAklnAn5cArZbAu5YAyNLA1s8A5E8A8lGBAFLBDVPBF9HBINNBKhUBM5PBPlPBTFeBWZhBZ5ZBdZSBgtWBkNkBnljBq9WBtc-Bvs5ByBJB0RJB2lGB49GB7JOB9hWB_xYCCFnCEZmCGpcCJxcCNJbCQpUCUFYCXdsCa91CeRyChxkCk9KCnRCCplCCr1BCuJPCwhSCytPC1FcC3RiC5pcC8JYC_dXDC9RDGRQDJxQDNRhDQpu"},
    {"ms":16492,"splits":[1100,4167,6833,10183,15583],"knocks":0,"falls":0,"ghost":"AEgxAFcxAHsxAJ4xAMQxAOcxAQ0xATIxAVYxAXsxAZ83AcRKAepRAg1NAjNDAldSAnxeAqFcAsVQAuo3Aw4_AzRFA1lAA31PA6JSA8lQBABdBDhtBG5xBKZqBNtYBRNIBUtLBXhfBZ1pBcFoBeZbBgxUBjBPBlVBBnlQBp5fBsNiBudaBw5NB0FNB3lIB7E4B-Y9CB5QCFRWCIxWCMRjCPBoCRViCTlQCV46CYRPCahVCc1QCfJICihICmBDCpU0Cs0_CwJECzpCC3JKC6hbC9diC_pdDCBNDEU5DGk5DI5DDLJUDNdaDP1VDSBEDUZBDWlBDY9BDbRADdg5Df00DiFFDkZSDmxUDpBLDrU_Dtk2Dv41"},
    {"ms":11925,"splits":[917,3633,6617,9233,11350],"knocks":0,"falls":0,"ghost":"AEgwAFcwAHswAJ8wANYwAQswAUMwAXswAbA0AehIAh1RAlVPAoRBAqgzAs1JAvFTAxZSAzxNA19NA4VMA6lJA85YA_NnBBdqBDxiBGBPBIY3BKtMBM9VBPRTBRhHBT89BXVTBapeBeJdBhdRBk85BocxBr0xBvI_BxhLBz1KB2JSB4ZaB6tXB89JB_VBCBpOCD5MCGZHCJpGCNJXCQpYCUBTCXdlCa1xCeVzChhpCjxVCmNGCpZGCs5GCwY9CzwwC3QwC6lAC-FO"},
    {"ms":13592,"splits":[1450,3700,6300,9433,13050],"knocks":0,"falls":0,"ghost":"AEgwAFcwAHswAJ4wAMQwAOcwAQ0wATJFAVhIAXZYAYRjAadhAdxVAhFmAklnAn5cArZiAu5tAyNrA1tdA5FaA8lpBAFpBDVdBF9FBIMzBIhTBKFiBMViBOpWBRNPBUtfBYNhBbhXBfBSBiZhBl5kBpZcBsNJBug8BwxQBzFZB1dXB3pKB6BGB8NWB-lWCA5kCDJoCFdgCH5cCLZcCO5XCSNUCVtmCZBzCch1CgBrCjVWCmE1CoU8CqpZCs9iCvNeCxlPCzxUC2JhC4dfC6tYC9tYDBFWDElQDIBQDLZYDO5rDSNx"},
    {"ms":17175,"splits":[1100,4167,6833,10867,16267],"knocks":0,"falls":0,"ghost":"AEgxAFcxAHsxAJ4xAMQxAOcxAQ0xATIxAVYxAXs3AZ9DAcRBAeo4Ag1OAjNZAldYAnxMAqFGAsVQAupYAw5UAzREA1lKA31PA6JSA8lQBABdBDhtBG5xBKZqBNtYBRNIBUtIBXhCBZ0wBcEwBeYwBgw7BjA1BlVFBnldBp5rBsNtBudkBwxPBwxaBxNnBy9nB11bB5VDB8s1CANBCDpRCGVWCIpWCK5WCNRmCPlnCR1eCUJICWZBCYtSCbFVCdRMCf1ICjNICmtBCqIyCtgyCxBHC0VSC31SC7VGC95WDANkDCdlDExbDHJMDJVMDLtLDN5eDQRrDSlsDU1kDXJhDZZVDbtbDeFjDgVgDipRDk43DnM1DphIDrxUDuJWDwVM"}
  ];
  function read():Entry[][]{
    let data:unknown;try{data=JSON.parse(localStorage.getItem(key)||'[]');}catch{}
    return Array.from({length:6},(_,i)=>{const row=Array.isArray(data)?data[i]:null;return Array.isArray(row)?row.filter(valid).sort((a,b)=>a.ms-b.ms).slice(0,5):[];});
  }
  export function board(n:number,hard:boolean){return read()[slot(n,hard)];}
  export function record(run:Post.Run){
    const entry:Entry={ms:Math.round(run.elapsed*1000),splits:run.splits.slice(),knocks:run.hits,falls:run.falls,ghost:encode(run.path)};
    const data=read(),i=slot(run.level.n,run.hard);data[i].push(entry);data[i].sort((a,b)=>a.ms-b.ms);data[i]=data[i].slice(0,5);
    try{localStorage.setItem(key,JSON.stringify(data));}catch{}
    return entry;
  }
  export function link(n:number,hard:boolean,e:Entry){
    const base=location.href.split('#')[0];return base+'#race2='+[n,hard?1:0,e.ms,e.splits.join('.'),e.ghost].join('~');
  }
  export function parse(hash:string):Challenge|null{
    if(!hash.startsWith('#race2=')||hash.length>7400)return null;
    const parts=hash.slice(7).split('~');if(parts.length!==5||!/^([012])$/.test(parts[0])||!/^([01])$/.test(parts[1]))return null;
    const e:Entry={ms:Number(parts[2]),splits:parts[3].split('.').map(Number),ghost:parts[4],knocks:0,falls:0};
    if(!valid(e))return null;
    const points=decode(e.ghost),expected=Math.min(1800,1+Math.floor(e.ms/(1000*Post.samplePeriod)));
    if(!points.length||Math.abs(points.length-expected)>1)return null;
    return {course:Number(parts[0]),hard:parts[1]==='1',entry:e};
  }
}
