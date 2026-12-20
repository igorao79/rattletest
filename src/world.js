const core = new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob('@@wasm@@'), c=>c.charCodeAt(0)))).exports;
const TAU = Math.PI*2, W=2400,H=1500, GW=40, GH=25, N=GW*GH, MAX=2400;
const clamp=(x,a,b)=>Math.min(b,Math.max(a,x)), wrap=(x,w)=>((x%w)+w)%w, delta=(x,w)=>x-Math.round(x/w)*w;
const species=[
  ['Aurelia','#56ffe0',0x7d97e410],
  ['Vespera','#b396ff',0x99ba9234],
  ['Solara','#ffb465',0x8bc5349a],
  ['Roselia','#ff719d',0xa8be6298],
  ['Cyanea','#69baff',0x9dbb084b]
];
const names=['Фотосинтез','Поиск пищи','Питание','Отдых'];
function hash(x){x=Math.imul(x^(x>>>16),0x7feb352d);x=Math.imul(x^(x>>>15),0x846ca68b);return (x^(x>>>16))>>>0}
function rng(seed){return ()=>hash(seed+=0x9e3779b9)/4294967296}
function grid(x,y){return Math.floor(x/60)+GW*Math.floor(y/60)}
function spawn(w,x,y,type,par=null,e=1450,roll=0){
  let id=++w.serial,rand=rng(w.seed+id*421),dna=par?core.mutate(par.dna,roll,w.mutation)>>>0:species[type][2];
  let c={id,x:wrap(x,W),y:wrap(y,H),type,dna,e,age:0,gen:par?par.gen+1:0,angle:par?par.angle+2.7:rand()*TAU,
    size:0.45+rand()**2*0.95,seed:rand(),parent:par?.id||0,born:w.t};
  c.px=c.x;c.py=c.y;c.pa=c.angle;c.pb=c.beat=c.seed*TAU;
  c.wander=0;c.prevTurn=c.turn=0;c.avoid=0;c.turnImpulse=0;c.prevDrive=c.drive=par?par.drive*.45:.45;
  w.cells.push(c);w.family[id]={id,parent:c.parent,dna:c.dna,type,gen:c.gen,born:w.t,death:null};
  if(par&&dna!==par.dna) w.changes++;
  return c;
}
function create(seed=4838){
  let rand=rng(seed), w={seed,t:0,serial:0,changes:0,light:80,mutation:19,rain:65,cells:[],food:Array.from({length:N},()=>Math.floor(rand()*105)),family:{},log:[]};
  const sites=[[0,-120,-60,1.87],[1,223,-168,1.53],[2,150,140,1.55],[3,-333,149,1.4],[4,-376,-205,1.29],[0,382,54,1.12]];
  for(let [type,x,y,s] of sites) spawn(w,W/2+x,H/2+y,type).size=s;
  for(let i=0;i<454;i++){
    let x,y,k=0;do{x=rand()*W;y=rand()*H;k++}while(k<25&&w.cells.some(c=>(c.x-x)**2+(c.y-y)**2<(c.id<7?114:39)**2));
    let r=rand(), c=spawn(w,x,y,r<.32?0:r<.555?1:r<.74?2:r<.89?3:4,null,980+Math.floor(rand()*1170));
    c.age=Math.floor(rand()*680);c.size*=.74;
  }
  for(let c of w.cells){if(c.id<=6)c.age=128;w.family[c.id].born=c.born=-c.age}
  for(let j=0;j<6;j++)separate(w);
  for(const c of w.cells){c.px=c.x;c.py=c.y;c.avoid=0}
  sample(w);return w;
}
function sample(w){let counts=species.map(()=>0);for(let c of w.cells) counts[c.type]++;w.log.push([w.t,...counts]);if(w.log.length>300)w.log.shift()}
function kill(w,c){w.family[c.id]={...w.family[c.id],death:w.t};let n=grid(c.x,c.y);w.food[n]=Math.min(160,w.food[n]+45)}
// Per-species cruise speed, turning response, beat rate and lateral stroke.
const gait=[
  [1.02,.77,.46,.08],   // Aurelia: long glides
  [.69,1.14,.32,.17],   // Vespera: broad arcs
  [.46,.59,.23,.04],    // Solara: carried by the water
  [1.29,.84,.62,.12],   // Roselia: quick runs
  [1.12,1.00,.52,.23]   // Cyanea: undulating swimmer
];

// A smooth periodic current is shared by cells and suspended particles.
function streamX(y,t){return .22*Math.sin(TAU*y/H*2+t*.009)+.08*Math.cos(TAU*y/H*5-t*.012)}
function streamY(x,t){return .18*Math.cos(TAU*x/W*3-t*.007)+.09*Math.sin(TAU*x/W*5+t*.008)}

// Food lives at the centres of tiles. Interpolate across tile edges, including seams.
function nutrient(f,x,y){
  let u=wrap(x/60-.5,GW),v=wrap(y/60-.5,GH),i=u|0,j=v|0;
  let k=(i+1)%GW,a=j*GW,b=(j+1)%GH*GW;
  u-=i;v-=j;
  return (f[a+i]*(1-u)+f[a+k]*u)*(1-v)+(f[b+i]*(1-u)+f[b+k]*u)*v
}

function swim(c,op,th,v,t,food){
  const [cruise,response,beat,sway]=gait[c.type],phase=c.seed*TAU;
  c.px=c.x;c.py=c.y;c.pa=c.angle;c.pb=c.beat;
  // Persistent turning noise with occasional short reorientations.
  c.wander=.89*c.wander+.009*((v>>>8)/8388608-1);
  if((v&255)<2)c.turnImpulse=((v&256)?1:-1)*(.06+.045*c.seed);
  c.turnImpulse*=.875;
  let seek=0;
  if(op===1){
    const dx=Math.cos(c.angle)*39,dy=Math.sin(c.angle)*39;
    const left=nutrient(food,c.x+dx+dy,c.y+dy-dx);
    const right=nutrient(food,c.x+dx-dy,c.y+dy+dx);
    seek=.088*Math.tanh((right-left)/38)
  }
  const target=(c.wander+c.turnImpulse+seek+.009*Math.sin(phase+t*.05))*response+c.avoid;
  c.turn+=.24*(clamp(target,-.115,.115)-c.turn);
  c.avoid*=.55;
  c.angle+=c.turn;
  // Damped drive prevents a discontinuity every eight ticks at an opcode change.
  const drive=th*cruise*(1.13-.25*c.seed)*(1-.12*Math.min(1,c.size))*(.75+.25*Math.min(1,c.e/650));
  c.drive+=.205*(drive-c.drive);
  c.beat+=beat*(.56+.16*c.seed+.46*c.drive);
  const forward=c.drive*(1+.12*Math.cos(c.beat*2));
  const lateral=sway*c.drive*Math.sin(c.beat),cs=Math.cos(c.angle),sn=Math.sin(c.angle);
  c.x=wrap(c.x+cs*forward-sn*lateral+streamX(c.y,t),W);
  c.y=wrap(c.y+sn*forward+cs*lateral+streamY(c.px,t),H)
}

function step(w){
  let f=w.food,t=++w.t,frame=hash(w.seed+Math.imul(t,7993)),density=new Uint16Array(N);
  let pop=[0,0,0,0,0];for(let c of w.cells){density[grid(c.x,c.y)]++;pop[c.type]++}
  for(let j=0;j<N;j++){
    if(hash(frame+j)%1000<w.rain*2.4)f[j]=Math.min(125,f[j]+4)
  }
  let old=w.cells;w.cells=[];
  for(let c of old){
    c.pr=radius(c);c.prevTurn=c.turn;c.prevDrive=c.drive;
    let j=grid(c.x,c.y),v=hash(frame^Math.imul(c.id,3911)),a=c.age++,dna=c.dna;
    let op=core.opcode(dna,a),th=core.thrust(dna,a)*.057;
    let intake=core.harvest(dna,a,f[j]);f[j]-=intake;
    let crowd=Math.max(0,density[j]-1)*2+Math.floor(old.length/660)+Math.floor(pop[c.type]/172);
    c.e=core.budget(dna,a,c.e,w.light,intake,crowd);
    if(!c.e){kill(w,c);continue}
    swim(c,op,th,v,t,f);
    w.cells.push(c);
    let split=core.offspring(dna,a,c.e,crowd);
    if(split&&w.cells.length+old.length<MAX){
      c.e-=split;
      const gap=radius(c)*.92+7;
      let child=spawn(w,c.x-Math.cos(c.angle)*gap,c.y-Math.sin(c.angle)*gap,c.type,c,split,hash(v));
      child.pr=0;
      child.size=.42+.72*child.seed**2;
    }
  }
  separate(w);if(t%10===0)sample(w);
}

// Soft contact between membranes, with periodic boundaries.
function separate(w){
  const bins=new Array(20*12),cs=w.cells,rs=cs.map(radius);
  for(let i=0;i<cs.length;i++){
    let c=cs[i],x=Math.floor(c.x/120),y=Math.floor(c.y/125);
    for(let a=x+19;a<=x+21;a++)for(let b=y+11;b<=y+13;b++){
      const list=bins[(a%20)+20*(b%12)];
      if(!list)continue;
      for(let j of list){
        let o=cs[j],dx=delta(c.x-o.x,W),dy=delta(c.y-o.y,H),min=(rs[i]+rs[j])*1.17;
        let q=dx*dx+dy*dy;
        if(q>=(min+15)**2)continue;
        if(q<1e-8){dx=1;dy=0;q=1}
        const dist=Math.sqrt(q),nx=dx/dist,ny=dy/dist;
        // Turn away before contact. Only a forward-facing neighbour obstructs us.
        const pressure=clamp((min+15-dist)/15,0,1);
        deflect(c,-nx,-ny,pressure);deflect(o,nx,ny,pressure);
        if(dist>=min)continue;
        const push=Math.min(w.t?3.2:25,(min-dist)*.84),weight=rs[j]/(rs[i]+rs[j]);
        c.x=wrap(c.x+nx*push*weight,W);c.y=wrap(c.y+ny*push*weight,H);
        o.x=wrap(o.x-nx*push*(1-weight),W);o.y=wrap(o.y-ny*push*(1-weight),H)
      }
    }
    (bins[x+y*20]??=[]).push(i)
  }
}

function deflect(c,x,y,pressure){
  const cs=Math.cos(c.angle),sn=Math.sin(c.angle),ahead=x*cs+y*sn;
  if(ahead<=0)return;
  const cross=cs*y-sn*x;
  c.avoid-=Math.tanh(cross*5+.04)*pressure*ahead*.068;
  c.drive*=1-.12*ahead*pressure
}
