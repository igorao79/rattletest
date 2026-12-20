const view=document.querySelector('#lens'),ctx=view.getContext('2d',{alpha:false});
let width=0,height=0,dpr=1,zoom=innerWidth>760?1.35:1,cam={x:W/2,y:H/2},sprites=[],dust,blend=1;
let tracking=false;
const motes=[],smallSprites=[],edgeSamples=[];
const offscreen=(w,h=w)=>{let s=document.createElement('canvas');s.width=w;s.height=h;return s};
function ball(g,x,y,r,c){g.fillStyle=c;g.beginPath();g.arc(x,y,r,0,TAU);g.fill()}
function haze(g,x,y,r,c,a){
  const z=g.createRadialGradient(x,y,0,x,y,r);
  z.addColorStop(0,c+a);z.addColorStop(1,c+'00');ball(g,x,y,r,z)
}
const palettes=[
  ['#021b26','#087d7d','#37f5c9','#defff5'],
  ['#150e36','#613aa1','#ba8fff','#fff0ff'],
  ['#321810','#b15316','#ffbb51','#fff5c6'],
  ['#2d102a','#ab285b','#ff658d','#ffe2c3'],
  ['#071c3d','#1961ae','#5abaff','#d1fcff']
];

// A fixed reference contour keeps the roots of the animated cilia on the membrane.
function specimen(t,v){
  const s=offscreen(512),g=s.getContext('2d'),rand=rng(302+v+t*736);
  const [deep,mid,col,lit]=palettes[t],phase=rand()*TAU;
  g.translate(256,256);g.scale(3.2,3.2);g.lineCap='round';
  function point(a,k=1){
    const u=Math.cos(a),h=Math.sin(a);
    let r=40*k*(1+.046*Math.sin(3*a+phase)+.024*Math.sin(5*a-phase)+.012*Math.cos(a*9+phase));
    switch(t){
      case 0:return [1.06*u*r,.87*h*r*(1+.19*u)];
      case 1:r*=1+.143*Math.sin(5*a+phase)+.052*Math.cos(3*a);return [1.1*u*r,.86*h*r];
      case 2:r*=1+.034*Math.cos(20*a);return [u*r,h*r*.98];
      case 3:return [u*r*1.43,h*r*(.67-.13*u*u)+k*4.9*(u*u-.46)];
      default:return [u*r*1.31,h*r*(.71+.10*u)+k*7*(u*u-.56)];
    }
  }
  function contour(k){
    g.beginPath();for(let j=0;j<200;j++)g.lineTo(...point(j*TAU/200,k));g.closePath()
  }
  function stroke(color,w){g.strokeStyle=color;g.lineWidth=w;g.stroke()}
  function orb(x,y,r,bright=false){
    const z=g.createRadialGradient(x-.29*r,y-.37*r,0,x,y,r);
    z.addColorStop(0,bright?lit:col+'88');z.addColorStop(.38,bright?col:mid+'94');
    z.addColorStop(.82,deep+'de');z.addColorStop(1,col+'a0');
    ball(g,x,y,r,z);stroke(lit+'7f',.28);
    ball(g,x-.26*r,y-.43*r,r*.17,lit+'c0')
  }
  // Membrane and translucent interior, pre-rendered once at microscope resolution.
  contour(1);g.shadowColor=col+'b0';g.shadowBlur=32;stroke(col+'ab',2.6);g.shadowBlur=0;
  const gel=g.createRadialGradient(-11,-14,2,0,0,t===3?56:46);
  gel.addColorStop(0,mid);gel.addColorStop(.38,mid+'ea');gel.addColorStop(.77,deep+'f7');
  gel.addColorStop(1,mid+'c5');g.fillStyle=gel;g.fill();
  g.save();g.clip();
  for(let i=0;i<19;i++){
    const [x,y]=point(rand()*TAU,rand()*.85);
    haze(g,x,y,8+rand()*17,i%2?deep:col,i%2?'ce':'56')
  }
  // Small cytoplasmic inclusions and curved striae.
  for(let i=0;i<1300;i++){
    const [x,y]=point(rand()*TAU,Math.sqrt(rand()));
    ball(g,x,y,.06+.77*rand()**4,i%3===0?lit+'62':i%3===1?col+'5e':deep+'a9')
  }
  for(let i=0;i<72;i++){
    const a=i*TAU/72,k=.42+.4*rand();
    g.beginPath();g.moveTo(...point(a-.35,k));
    g.quadraticCurveTo(...point(a,k-.25*rand()),...point(a+.38,k+.085));
    stroke(i%2?deep+'56':col+'52',.28+rand()*.45)
  }
  if(t===2){
    for(let j=0;j<40;j++){
      const a=j*TAU/40;
      g.beginPath();g.moveTo(...point(a,.36));g.lineTo(...point(a+.04,.95));
      stroke(j%2?lit+'71':deep+'ba',.74);
      for(let k=0;k<4;k++)ball(g,...point(a+.02,.49+k*.104),.7,lit+'aa')
    }
  }
  for(let i=0;i<28;i++){
    let a=TAU*(i+rand())/28,[x,y]=point(a,.5+.34*rand());
    orb(x,y,.8+3.1*rand()**2,i%5===0)
  }
  // Each species has a different arrangement of lobes, granules and nuclei.
  const cores=[
    [[3,1,14]], [[-6,-3,12],[12,8,6]], [[0,0,13]],
    [[-17,1,10],[13,-2,9]], [[-20,1,7],[0,-3,9],[18,0,7]]
  ][t];
  for(let [x,y,r] of cores){
    x+=rand()*3-1.5;y+=rand()*3-1.5;
    haze(g,x,y,r*1.8,col,'cd');
    ball(g,x,y,r*1.06,deep+'ba');stroke(lit+'d1',.55);
    const z=g.createRadialGradient(x-r*.3,y-r*.35,0,x,y,r);
    z.addColorStop(0,lit);z.addColorStop(.44,col);z.addColorStop(.87,mid);z.addColorStop(1,col);
    ball(g,x,y,r*.94,z);
    for(let i=0;i<105;i++){
      const a=rand()*TAU,d=Math.sqrt(rand())*r*.89;
      ball(g,x+d*Math.cos(a),y+d*Math.sin(a),r*(.018+rand()**3*.11),i%3?lit+'ae':deep+'7c')
    }
    orb(x+r*.21,y+r*.19,r*.35);orb(x-r*.33,y-r*.32,r*.17,true)
  }
  contour(.925);stroke(col+'82',3);contour(.97);stroke(deep+'97',1.5);
  for(let i=0;i<175;i++){
    const a=TAU*i/175;
    g.beginPath();g.moveTo(...point(a,.82+rand()*.1));g.lineTo(...point(a+.018,1));
    stroke(lit+'92',.3+rand()*.36)
  }
  g.restore();
  contour(1);stroke(col,1.65);contour(1.013);stroke(lit+'dc',.57);
  contour(.88);stroke(col+'9c',.5);
  const fringe=[68,42,40,86,48][t],roots=[];
  for(let i=0;i<fringe;i++){
    const a=TAU*i/fringe,[x,y]=point(a),[u,v]=point(a+.018);
    const dir=Math.atan2(x-u,v-y),len=t===2?(i%2?4:11):3+rand()*5;
    roots.push([x/40,y/40,dir,len/40]);
    g.beginPath();g.moveTo(x,y);g.lineTo(x+Math.cos(dir)*len*.5,y+Math.sin(dir)*len*.5);
    stroke(col+'7c',.43);
    if(t===2){
      g.lineTo(x+Math.cos(dir)*len,y+Math.sin(dir)*len);stroke(col+'b9',.65);
      ball(g,x+Math.cos(dir)*len,y+Math.sin(dir)*len,i%2?.6:1,lit+'d0')
    }
  }
  edgeSamples.push(roots);
  return s
}
function prepare(){
  for(let t=0;t<5;t++){
    const set=Array.from({length:4},(_,v)=>specimen(t,v));
    sprites.push(set);
    smallSprites.push(set.map(img=>{const s=offscreen(144);const g=s.getContext('2d');
      g.imageSmoothingQuality='high';g.drawImage(img,0,0,144,144);return s}))
  }
  dust=offscreen(W,H);const g=dust.getContext('2d'),rand=rng(597);
  g.fillStyle='#021018';g.fillRect(0,0,W,H);
  // Soft, tileable layers of out-of-focus material below the focal plane.
  for(let i=0;i<205;i++){
    const x=rand()*W,y=rand()*H,r=18+rand()**2*300;
    const col=['#107279','#103455','#03404d','#02080e'][i%4];
    for(let a of [-W,0,W])for(let b of [-H,0,H]){
      const u=x+a,v=y+b;
      if(u+r>=0&&u-r<W&&v+r>=0&&v-r<H)haze(g,u,v,r,col,i%4===3?'bf':'34')
    }
  }
  for(let i=0;i<19000;i++){
    const x=rand()*W,y=rand()*H,v=rand();
    g.globalAlpha=.06+rand()*.21;
    if(v>.976)haze(g,x,y,rand()*13+4,'#81c7bc','c8');
    ball(g,x,y,.2+v**4*1.15,i%3?'#a4d7d9':'#6099c3')
  }
  for(let i=0;i<830;i++)motes.push({x:rand()*W,y:rand()*H,p:rand()*TAU,z:rand()})
}
function resize(){
  width=view.clientWidth;height=view.clientHeight;dpr=Math.min(devicePixelRatio||1,2);
  view.width=width*dpr;view.height=height*dpr;
  setZoom(zoom)
}
function unit(){return Math.max(.82,width/1410,height/900)*zoom}
function setZoom(z){
  zoom=clamp(z,Math.max(width/W,height/H)/(unit()/zoom),6);
  $('level').textContent=Math.round(zoom*100)+'%';
}
function space(x,y,side=0){
  let span=width/worlds.length;
  return [wrap(cam.x+(x-(side+.5)*span)/unit(),W),wrap(cam.y+(y-height/2)/unit(),H)]
}
function radius(c){return (9+21*c.size)*(.66+.34*Math.min(1,c.age/90))*(.83+.17*Math.min(1,c.e/1650))}
function nearest(w,x,y){
  let best=null,d=Infinity;
  for(const c of w.cells){
    const p=pose(c),dist=Math.hypot(delta(x-p.x,W),delta(y-p.y,H));
    if(p.r>0&&dist<Math.max(15/unit(),p.r*1.4)&&dist<d){best=c;d=dist}
  }
  return best
}
// Render between physics samples. The shortest displacement crosses a wrapped
// edge without sending the cell back through the middle of the microscope.
function pose(c){
  const k=blend, r=radius(c);
  return {x:wrap(c.px+delta(c.x-c.px,W)*k,W),y:wrap(c.py+delta(c.y-c.py,H)*k,H),
    a:c.pa+(c.angle-c.pa)*k,b:c.pb+(c.beat-c.pb)*k,r:(c.pr??r)*(1-k)+r*k,
    turn:c.prevTurn+(c.turn-c.prevTurn)*k,drive:c.prevDrive+(c.drive-c.prevDrive)*k}
}
function filaments(c,pose,r,b,px,v){
  const t=c.type,col=species[t][1],n=[2,3,0,1,2][t],turn=pose.turn*5;
  // A travelling wave propagates from the root to a trailing tip.
  if(px>=7&&n){
    const root=[.84,.83,0,1.29,1.19][t],length=[1.65,1.15,0,2.16,2.02][t];
    const segments=px>35?28:14;
    for(let j=0;j<n;j++){
      const z=j-(n-1)*.5,len=r*length*(1+.15*Math.cos(c.seed*17+j*3));
      ctx.beginPath();
      for(let k=0;k<=segments;k++){
        const p=k/segments;
        const wave=Math.sin(7.4*p-b+c.seed*14+z*.95);
        const y=z*(.19+.38*p)+turn*p*p+wave*(.03+.22*p)*(.66+.27*pose.drive);
        ctx.lineTo(-root*r-len*p,y*r)
      }
      ctx.strokeStyle=col+'b0';ctx.lineWidth=.29+r*.024;ctx.stroke()
    }
  }
  if(t===2||px<12)return;
  const roots=edgeSamples[t*4+v],stride=px<22?2:1;
  ctx.beginPath();
  for(let i=0;i<roots.length;i+=stride){
    let [x,y,d,l]=roots[i];
    const sweep=Math.sin(b*1.45-i*TAU*5/roots.length);
    const ang=d+.50*sweep+.28*y;
    const len=r*l*(.94+.2*sweep);
    ctx.moveTo(r*x,r*y);ctx.lineTo(r*x+Math.cos(ang)*len,r*y+Math.sin(ang)*len)
  }
  ctx.lineWidth=.29+.009*r;ctx.strokeStyle=col+'80';ctx.stroke()
}
function organism(c,p,x,y,s,side,time){
  const t=c.type,v=c.id%4,r=p.r,b=p.b,px=r*s,col=species[t][1];
  if(px<.2)return;
  const selected=chosen===c.id&&side===active;
  ctx.save();ctx.translate(x,y);
  ctx.rotate(p.a+.043*Math.sin(b)*[.85,1.4,.38,.75,1.55][t]);
  const stretch=1+.021*Math.sin(2*b)+.019*Math.sin(c.seed*47+time*2.2);
  ctx.scale(stretch,1/stretch);
  ctx.globalAlpha=(filter>=0&&filter!==t&&!selected) ? .13 : .96;
  filaments(c,p,r,b,px,v);
  const size=r*4;
  ctx.drawImage((px*dpr>51?sprites:smallSprites)[t][v],-size/2,-size/2,size,size);
  if(px>23){
    // Motile inclusions are tied to the body, not the screen.
    for(let j=0;j<6;j++){
      const a=c.seed*54+j*2.4+.16*Math.sin(b*.35+j),k=.52+.08*Math.cos(j*8+b*.43);
      const u=r*k*Math.cos(a),v=r*k*Math.sin(a)*(t>2?.74:1);
      ball(ctx,u,v,r*(.02+.022*(j%3)),col+'91');
      ball(ctx,u-.012*r,v-.01*r,r*.016,'#ffffffc5')
    }
  }
  ctx.restore();
  if(selected||hover===c){
    const radius=1.58*r+6/s;
    ctx.strokeStyle=selected?'#dffff1':'#b6fff5aa';ctx.lineWidth=1.35/s;
    for(let i=0;i<4;i++){
      const a=i*TAU/4;
      ctx.beginPath();ctx.arc(x,y,radius,a-.31,a+.31);ctx.stroke()
    }
    if(selected){
      ctx.fillStyle='#e3fff7';ctx.textAlign='center';ctx.font=(11/s)+'px Menlo, monospace';
      ctx.fillText(species[t][0]+'  ·  '+c.id,x,y-radius-9/s)
    }
  }
}
function renderWorld(w,side){
  const s=unit(),span=width/worlds.length,ox=(side+.5)*span,oy=height/2;
  const limit=span/2/s,hy=oy/s,time=(Math.max(0,w.t-1+blend))/12;
  ctx.save();ctx.beginPath();ctx.rect(side*span,0,span,height);ctx.clip();ctx.translate(ox,oy);ctx.scale(s,s);
  for(let a of [-W,0,W])for(let b of [-H,0,H]){
    const x=a-cam.x,y=b-cam.y;
    if(x>limit||y>hy||x+W< -limit||y+H< -hy)continue;
    ctx.drawImage(dust,x,y,W+.4,H+.4)
  }
  ctx.lineCap='round';
  for(const m of motes){
    const x=delta(m.x-cam.x+12*Math.sin(.16*time+m.p)+m.z*4*time,W);
    const y=delta(m.y-cam.y+9*Math.cos(.25*time+2*m.p),H);
    if(Math.abs(x)>limit+8||Math.abs(y)>hy+8)continue;
    if(m.z>.92)ball(ctx,x,y,4.8,'#78bcd00d');
    ball(ctx,x,y,.35+1.25*m.z,m.z>.92?'#baebe434':'#8edfee52')
  }
  for(let i=0;i<N;i++){
    if(w.food[i]<10)continue;
    let x=delta(i%GW*60+30-cam.x,W),y=delta((i/GW|0)*60+30-cam.y,H);
    if(Math.abs(x)>limit+34||Math.abs(y)>hy+34)continue;
    for(let j=0;j<w.food[i]/26;j++){
      const v=hash(i*24+j),a=x+v%55-27+2*Math.cos(time*.64+i),b=y+(v>>>12)%55-27+2*Math.sin(time*.8+j+i);
      const size=.6+(v%6)*.12;
      ball(ctx,a,b,size*2.6,'#a3fbb516');ball(ctx,a,b,size,'#c9ff9f99')
    }
  }
  for(const c of w.cells){
    const p=pose(c),x=delta(p.x-cam.x,W),y=delta(p.y-cam.y,H),pad=p.r*3.8;
    if(Math.abs(x)>limit+pad||Math.abs(y)>hy+pad)continue;
    organism(c,p,x,y,s,side,time);
    // A fully zoomed-out lens can show two halves of a wrapping cell.
    const dx=Math.abs(x)+limit+pad>W?-Math.sign(x)*W:0;
    const dy=Math.abs(y)+hy+pad>H?-Math.sign(y)*H:0;
    if(dx)organism(c,p,x+dx,y,s,side,time);
    if(dy)organism(c,p,x,y+dy,s,side,time);
    if(dx&&dy)organism(c,p,x+dx,y+dy,s,side,time)
  }
  ctx.restore()
}
function draw(){
  if(tracking){
    const c=current().cells.find(c=>c.id===chosen);
    if(!c)tracking=false;
    else{const p=pose(c);cam.x=p.x;cam.y=wrap(p.y-(width<761?height*.15/unit():0),H)}
  }
  ctx.setTransform(dpr,0,0,dpr,0,0);ctx.fillStyle='#021018';ctx.fillRect(0,0,width,height);
  worlds.forEach(renderWorld)
}
