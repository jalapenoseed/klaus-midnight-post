namespace Post {
  export type Pad={x:number,y:number,kind:'spring'|'boost'};
  export type BlockKind='crate'|'stamp'|'ice';
  export type Block={x:number,y:number,kind:BlockKind,spent:boolean,broken:boolean,bump:number};
  export type EnemyKind='goose'|'toy'|'snowball';
  export type Enemy={home:number,y:number,range:number,rate:number,phase:number,kind:EnemyKind,x:number,facing:number,down:boolean};
  type Strip=[number,number,number]; // left edge, right edge, surface height
  type Deck=[number,number,number,Surface['kind']];
  type Course={ground:Strip[],decks:Deck[],windows:number[],attics:number[],boost:[number,number][],spring:[number,number][],walls:number[],bonus:number[],ice:number[],patrols:number[],expert:number[],scenery:number[],par:[number,number,number],brief:string};
  export const courses:Course[]=[
    {
      brief:'Harbor sprint · Chain the gold belts across the docks.',
      ground:[[-240,350,0],[410,680,4],[736,1018,0],[1083,1360,8],[1428,1668,1],[1740,2004,4],[2084,2330,0],[2398,2640,7],[2714,3040,0]],
      decks:[[521,564,24,'crate'],[590,658,48,'awning'],[706,820,58,'roof'],[851,951,49,'roof'],[1260,1330,26,'awning'],[1391,1465,31,'awning'],[1905,1984,24,'awning'],[2018,2130,45,'roof'],[2162,2240,56,'roof'],[2483,2530,24,'crate'],[2570,2690,44,'roof']],
      windows:[206,895,1515,2188,2810],attics:[1,3],
      boost:[[104,0],[615,48],[1286,26],[2058,45],[2603,44]],spring:[[1935,4]],
      walls:[475,1188,1808,2460],bonus:[290,970,1575,2275],ice:[653,1300,2501],
      patrols:[537,1168,1849,2555],expert:[852,1568,2146,2900],scenery:[-94,1000,2060],par:[12.5,17,23]
    },{
      brief:'Roof relay · Spring from the foundry to the high catwalks.',
      ground:[[-240,387,0],[437,695,12],[753,981,23],[1048,1294,6],[1360,1578,0],[1637,1868,16],[1935,2149,30],[2212,2450,18],[2522,2742,4],[2815,3024,16],[3090,3378,5]],
      decks:[[155,221,22,'crate'],[255,346,47,'roof'],[402,508,74,'roof'],[540,645,86,'roof'],[700,837,80,'roof'],[876,956,55,'awning'],[1068,1130,34,'awning'],[1161,1268,62,'roof'],[1312,1470,68,'roof'],[1534,1620,43,'awning'],[1810,1870,43,'awning'],[1910,2020,75,'roof'],[2070,2170,88,'roof'],[2211,2301,71,'roof'],[2590,2670,35,'awning'],[2721,2850,62,'roof'],[2915,2996,79,'roof'],[3045,3175,63,'roof']],
      windows:[313,846,1480,2240,3141],attics:[0,1,3,4],
      boost:[[277,47],[566,86],[1195,62],[2110,88],[2946,79]],spring:[[209,0],[101,0],[1110,6],[1832,16],[2621,4]],
      walls:[551,1107,1755,2384,2851],bonus:[326,891,1511,2348,3220],ice:[633,1437,2123,2891],
      patrols:[475,924,1427,2061,2648],expert:[600,1157,1752,2302,3225],scenery:[-102,1300,2454],par:[14.5,19,27]
    },{
      brief:'Ridge traverse · Spring over the ravines or land on the ice shelves.',
      ground:[[-240,321,2],[415,638,16],[728,946,32],[1065,1270,14],[1375,1585,0],[1676,1843,22],[1960,2212,39],[2316,2508,19],[2625,2823,3],[2923,3122,18],[3222,3437,33],[3544,3847,9]],
      decks:[[197,267,26,'awning'],[295,367,53,'roof'],[375,404,2,'bridge'],[560,620,43,'roof'],[662,702,5,'bridge'],[836,920,63,'roof'],[980,1029,13,'bridge'],[1210,1286,48,'roof'],[1303,1348,-3,'bridge'],[1500,1590,33,'roof'],[1620,1650,-4,'bridge'],[1730,1802,57,'roof'],[1874,1926,10,'bridge'],[2075,2164,75,'roof'],[2240,2285,15,'bridge'],[2460,2543,48,'roof'],[2550,2588,1,'bridge'],[2742,2818,35,'roof'],[2850,2896,-5,'bridge'],[3100,3182,56,'roof'],[3364,3438,66,'roof'],[3470,3510,8,'bridge']],
      windows:[230,861,1535,2390,3620],attics:[0,1,2,4],
      boost:[[224,26],[866,63],[1749,57],[2491,48],[3380,66]],spring:[[282,2],[590,16],[904,32],[1239,14],[1552,0],[1809,22],[2180,39],[2475,19],[2791,3],[3085,18],[3406,33]],
      walls:[490,1120,1708,2370,3016],bonus:[181,796,1472,2672,3340],ice:[578,1187,1990,2948,3675],
      patrols:[521,1112,1483,2093,2744,3302],expert:[835,1739,2394,3008,3682],scenery:[-110,1550,3000],par:[18,25,34]
    }
  ];
  export function buildCourse(n:number,hard:boolean):Level{
    const spec=courses[n],ground=spec.ground.map(([left,right,level],i):Surface=>({left,right,level,kind:i%4===2?'bridge':'quay',seed:910+n*380+i*37}));
    const perches=spec.decks.map(([left,right,level,kind],i)=>({left,right,level,kind,seed:609+i*79+n}));
    const baseAt=(x:number)=>ground.find(g=>g.left<=x&&g.right>=x)?.level??-22;
    const stops=spec.windows.map((x,i):Stop=>{
      const [kid,note,thanks]=residents[n*5+i];
      return {x,base:baseAt(x),kid,note,thanks,kind:/letter|note/i.test(note)?'letter':'gift',seed:333+26*i+88*n,style:(i+n*2)%5,high:spec.attics.includes(i),done:false};
    });
    const pads:Pad[]=[...spec.boost.map(([x,y])=>({x,y,kind:'boost' as const})),...spec.spring.map(([x,y])=>({x,y,kind:'spring' as const}))];
    const stamps:Stamp[]=[];
    ground.slice(0,-1).forEach((g,i)=>{const next=ground[i+1];for(let k=1;k<=3;k++){const f=k/4;stamps.push({x:g.right+(next.left-g.right)*f,y:g.level+(next.level-g.level)*f+21+Math.sin(Math.PI*f)*34,taken:false});}});
    perches.filter((p,i)=>i%3===0&&p.kind!=='bridge').forEach(p=>stamps.push({x:(p.left+p.right)/2,y:p.level+20,taken:false}));
    const blocks:Block[]=[];
    function block(x:number,y:number,kind:BlockKind){blocks.push({x,y,kind,spent:false,broken:false,bump:0});}
    spec.walls.forEach((x,i)=>{const base=baseAt(x);block(x,base,'crate');if(hard&&i%2===0)block(x,base+22,'crate');});
    spec.bonus.forEach(x=>block(x,baseAt(x)+49,'stamp'));
    spec.ice.forEach(x=>block(x,baseAt(x),'ice'));
    if(hard)spec.expert.filter((_,i)=>i%2===1).forEach(x=>block(x+17,baseAt(x+17)+48,'ice'));
    const enemies:Enemy[]=[...spec.patrols,...(hard?spec.expert:[])].map((x,i)=>{
      const g=ground.find(p=>x>=p.left&&x<=p.right)!;
      const range=Math.min(34,g.right-x-10,x-g.left-10);
      return {home:x,x,y:g.level,range:Math.max(6,range),rate:(1.6+n*.16)*(hard?1.4:1),phase:i*1.9,kind:(['goose','toy','snowball'] as const)[n],facing:1,down:false};
    });
    return {n,name:names[n],ground,perches,stops,stamps,pads,blocks,enemies,length:ground[ground.length-1].right};
  }
}

