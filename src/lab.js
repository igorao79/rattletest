const paths={
 orbit:'M21 12a9 9 0 1 1-9-9 M21 5a2 2 0 1 1-4 0 2 2 0 0 1 4 0 M15 12a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
 tree:'M10 3h4v4h-4zM3 16h5v5H3zM16 16h5v5h-5zM12 7v5m-7 4v-4h14v4',
 split:'M10 4H5q-2 0-2 2v12q0 2 2 2h5zM14 4h5q2 0 2 2v12q0 2-2 2h-5z',
 help:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0 M9 9a3 3 0 1 1 5 2.2Q12 12 12 14 M12 17v.2',
 sliders:'M3 7h3m5 0h10M3 17h10m5 0h3M11 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0 M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 plus:'M12 4v16M4 12h16',minus:'M4 12h16',up:'M6 15l6-6 6 6',down:'M6 9l6 6 6-6',close:'M5 5l14 14M5 19 19 5',
 cursor:'M4 3 20 11 13 13 10 21Z',
 hand:'M7 12V5a1.6 1.6 0 0 1 3.2 0v5-7a1.6 1.6 0 1 1 3.2 0v7-5a1.6 1.6 0 1 1 3.2 0v6-3a1.6 1.6 0 1 1 3.2 0v7c0 9-10 9-13 4l-4-6c-1.5-3 1-4 2.5-2L7 13z',
 cell:'M14 3Q9 0 5 5T3 16Q7 23 14 21T21 11 M13 11a3 3 0 1 1-6 0 3 3 0 0 1 6 0 M19 2v6m-3-3h6 M15 16h.3',
 feed:'M12 2C9 7 4.5 11.5 4.5 15a7.5 7.5 0 0 0 15 0C19.5 11.5 15 7 12 2zM8 15q0 3 3 3',
 dna:'M3 3c0 14 18 4 18 18 M21 3C21 17 3 7 3 21 M6 6h5M13 18h5M8 15l2 3M14 6l2 3',
 eraser:'M3 13 13 3q1-1 2 0l6 6q1 1 0 2L11 21H8l-5-5q-1.5-1.5 0-3 M7 9l8 8M10 21h11',
 fit:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
 back:'M4 11a8 8 0 1 1 1.7 6 M4 4v7h7 M12 8v5l3 2',
 pause:'M6 5h3.5v14H6zM14.5 5H18v14h-3.5z',play:'M7 4l12 8-12 8z',
 step:'M5 5l10 7-10 7z M19 5v14',
 fork:'M5 21V7M2 10l3-3 3 3 M5 16C5 10 18 15 18 7V3m-3 3 3-3 3 3'
}
const icon=k=>'<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round"><path d="'+paths[k]+'"/></svg>';
for(let el of document.querySelectorAll('[data-i]')){
  el.insertAdjacentHTML('afterbegin',icon(el.dataset.i));if(!el.title)el.title=el.textContent
}
$('mark').innerHTML=Array.from({length:9},(_,i)=>'<ellipse cx="20" cy="12.2" rx="5.1" ry="10.1" transform="rotate('+40*i+' 20 20)" fill="none" stroke="currentColor" stroke-width="1.5"/>').join('');
let worlds=[create()],active=0,chosen=0,hover=null,filter=-1,tool='select',seedType=0,playing=true,speed=1,
  title='Эдем-01',serial=1,historyList=[],forkTime=0,noticeTimer,folded=innerWidth<761||innerHeight<655;
const current=()=>worlds[active],fmt=x=>x.toLocaleString('ru-RU'),counts=w=>{let a=[0,0,0,0,0];for(let c of w.cells)a[c.type]++;return a};
function toast(message,ms=2800){clearTimeout(noticeTimer);$('notice').textContent=message;$('notice').hidden=false;noticeTimer=setTimeout(()=>$('notice').hidden=true,ms)}
function snapshot(){
  const entry={active,forkTime,worlds:worlds.map(w=>({...w,cells:w.cells.map(c=>({...c})),food:w.food.slice(),log:w.log.slice(),family:{...w.family}}))};
  historyList.push(entry);if(historyList.length>18)historyList.shift()
}
function rewind(){
  if(!historyList.length)return;
  let s=historyList.pop();worlds=s.worlds;active=s.active;forkTime=s.forkTime;chosen=0;hover=null;filter=-1;playing=false;debt=0;blend=1;tracking=false;
  refresh();toast('Возврат к такту '+fmt(current().t))
}
function tick(){
  if(current().t%100===0)snapshot();
  for(let w of worlds)step(w);
  blend=1
}
function play(p){
  playing=p;$('pause').innerHTML=icon(p?'pause':'play');$('pause').title=(p?'Пауза':'Продолжить')+' · Пробел';$('pause').ariaLabel=$('pause').title;
  $('state').textContent=p?(speed===1?'В реальном времени':'Скорость '+speed+'×'):'Пауза';
  $('state').parentElement.style.color=p?'':'#ffc277'
}
function fold(v){folded=v;$('stats').classList.toggle('folded',v);$('expand').hidden=v;$('fold').innerHTML=icon(v?'down':'up')}
function refresh(){
  play(playing);let two=worlds.length===2;
  $('divide').hidden=$('labels').hidden=!two;$('compare').classList.toggle('on',two);$('sim').classList.toggle('on',!two);
  $('name').textContent=title;$('fork').innerHTML=icon(two?'orbit':'fork')+(two?'Оставить мир '+(active?'B':'A'):'Разделить мир');
  $('fork').title=two?'Завершить сравнение':'Создать параллельный мир'; update()
}
function plot(w){
  let g=$('plot').getContext('2d'),arr=w.log.map(a=>a.slice(1).reduce((x,y)=>x+y,0)).slice(-65);
  arr.push(w.cells.length);
  let lo=Math.min(...arr),hi=Math.max(...arr),range=Math.max(15,hi-lo);
  g.clearRect(0,0,440,114);let z=g.createLinearGradient(0,0,0,114);z.addColorStop(0,'#59ffcf40');z.addColorStop(1,'#59ffcf01');
  g.beginPath();let y;
  arr.forEach((n,i)=>{y=8+(hi-n+((range-hi+lo)/2))*91/range;g.lineTo(i*432/(arr.length-1)+1,y)});
  g.strokeStyle='#65edcc';g.lineWidth=3;g.lineJoin='round';g.stroke();g.lineTo(433,114);g.lineTo(0,114);g.closePath();g.fillStyle=z;g.fill();ball(g,433,y,5,'#91ffe1');
  let change=arr.at(-1)-arr[0];$('growth').textContent=(change>0?'↗ ':change<0?'↘ ':'')+(arr[0]?Math.abs(change*100/arr[0]).toFixed(1).replace('.',',')+'%':'—');
  $('growth').title='Изменение за последние '+Math.min(w.t,650)+' тактов';$('growth').className=change<0?'down':''
}
function update(){
  let w=current(),a=counts(w);
  $('back').disabled=!historyList.length;$('cycle').textContent='Такт '+fmt(w.t);
  $('total').textContent=fmt(w.cells.length);$('num').textContent=a.filter(n=>n>0).length;
  $('mutations').innerHTML=icon('dna')+'Мутации<b>'+fmt(w.changes)+'</b>';
  a.forEach((n,i)=>{let row=$('rows').children[i];row.lastChild.textContent=fmt(n);row.classList.toggle('picked',i===filter)});
  plot(w);
  if(worlds.length===2){
    ['aWorld','bWorld'].forEach((key,i)=>{let el=$(key);el.textContent=(i?'B':'A')+' · '+fmt(worlds[i].cells.length);el.classList.toggle('picked',i===active)});
    let b=counts(worlds[1-active]);$('cycle').textContent+='  ·  Δ '+fmt(a.reduce((s,n,i)=>s+Math.abs(n-b[i]),0))
  }
  if(!chosen)tracking=false;
  if(chosen)inspect(w);$('cell').hidden=!chosen;$('stats').hidden=!!chosen
}
function inspect(w){
  let c=w.cells.find(c=>c.id===chosen);if(!c){chosen=0;tracking=false;toast('Жизненный цикл завершён');return}
  let card=$('cell'),str=species[c.type][0],col=species[c.type][1];
  let row=(s,v)=>'<div class="row detail">'+s+'<b>'+v+'</b></div>';
  if(card.dataset.id!==String(c.id)||card.dataset.dna!==String(c.dna)){
    card.dataset.id=c.id;card.dataset.dna=c.dna;
    card.innerHTML='<div class="row">'+mini(c.type)+'<div><h2 style="color:'+col+'">'+str+'</h2><small>Особь № '+c.id+'</small></div><button class="small" title="Закрыть">'+icon('close')+'</button></div><div id="life"></div><div class="row sub"><b>ДНК</b><span>'+hex(c.dna)+'</span></div><div class="code">'+Array.from({length:8},(_,i)=>'<span title="'+names[core.opcode(c.dna,i*8)]+'">'+['Ф','П','Е','О'][core.opcode(c.dna,i*8)]+'</span>').join('')+'</div><small id="op"></small>'+['Подвижность','Пигмент','Усвоение пищи','Долголетие'].map((n,i)=>row(n,core.gene(c.dna,i)+' / 15')).join('')+'<button id="track"></button><button class="primary">'+icon('tree')+'Родословная</button>';
    $('track').onclick=()=>{
      tracking=!tracking;
      if(tracking)setZoom(Math.max(zoom,width<761?1.8:Math.min(3,width/390)));
      update()
    };
    card.querySelector('.small').onclick=()=>{chosen=0;update()};card.querySelector('.primary').onclick=()=>tree(c.id)
  }
  card.classList.toggle('watching',tracking);
  $('track').textContent=tracking?'Прекратить слежение':'Следить за клеткой';
  $('track').setAttribute('aria-pressed',tracking);
  $('life').innerHTML=row('Поколение',c.gen)+row('Возраст',c.age+' такт.')+row('Энергия',c.e)+'<div class="bar"><i style="width:'+c.e/32+'%"></i></div>';
  card.querySelectorAll('.code span').forEach((s,i)=>s.classList.toggle('current',i===(c.age>>3)%8));
  $('op').textContent='Команда · '+names[core.opcode(c.dna,c.age)]
}
const hex=v=>v.toString(16).toUpperCase().padStart(8,'0'),modal=$('dialog');
function show(head,content,wide=false){
  $('heading').textContent=head;$('content').innerHTML=content;modal.classList.toggle('wide',wide);
  if(!modal.open)modal.showModal()
}
function tree(id){
  let w=current(),f=w.family,all=Object.values(f),record=f[id]||f[w.cells.reduce((best,c)=>!best||c.gen>best.gen?c:best,null)?.id]||all.at(-1);
  if(!record)return;
  let path=[],c=record;while(c){path.unshift(c);c=f[c.parent]}
  const node=c=>'<button class="'+(c.id===record.id?'picked ':'')+(c.death===null?'':'dead')+'" data-id="'+c.id+'">'+mini(c.type)+'№'+c.id+(f[c.parent]&&f[c.parent].dna!==c.dna?'<em>✦</em>':'')+'</button>';
  let kids=all.filter(c=>c.parent===record.id);
  show('Древо жизни','<div class="row"><b>'+species[record.type][0]+' №'+record.id+'</b><span>Поколение '+record.gen+'</span></div><p>ДНК '+hex(record.dna)+' · '+(record.death===null?'Живёт':'Жизнь завершена')+' · Потомков первого поколения '+kids.length+'</p><div id="family">'+path.map(c=>'<div>'+node(c)+'</div>').join('')+(kids.length?'<div class="children">'+kids.map(node).join('')+'</div>':'')+'</div><p>Выберите предка или потомка. Звёздочкой отмечены отличия ДНК от родителя. Серые узлы — погибшие особи.</p><div class="row"><button id="other">Другая ветвь</button><button id="find" '+(record.death===null?'':'disabled')+'>Найти в мире ↗</button></div>',true);
  $('family').scrollTop=$('family').scrollHeight;
  $('family').onclick=e=>{let b=e.target.closest('button');if(b)tree(+b.dataset.id)};
  $('other').onclick=()=>{let list=w.cells.length?w.cells:all;tree(list[Math.floor(Math.random()*list.length)].id)};
  $('find').onclick=()=>{let cell=w.cells.find(c=>c.id===record.id);if(cell){chosen=cell.id;cam={x:cell.x,y:cell.y};setZoom(Math.max(2,zoom));play(false);modal.close();update()}}
}
function fork(){
  if(worlds.length===2){finish();return}
  snapshot();worlds.push(structuredClone(current()));forkTime=current().t;active=1;chosen=0;filter=-1;refresh();
  toast('Миры идентичны. Инструментом ДНК измените клетку справа.',5100);
  if(width<1120)fold(true)
}
function finish(){
  if(worlds.length<2)return;
  show('Завершить сравнение','<p>С момента разделения прошло '+fmt(current().t-forkTime)+' такт. Выберите мир, в котором продолжится эксперимент.</p>'+worlds.map((w,i)=>'<button class="primary">Оставить '+(i?'B':'A')+' · '+w.cells.length+' особей</button>').join(''));
  $('content').querySelectorAll('button').forEach((b,i)=>b.onclick=()=>{snapshot();worlds=[worlds[i]];active=0;chosen=0;modal.close();refresh()})
}
function selectWorld(i){if(active!==i){active=i;chosen=0;refresh()}}
function newWorld(){
  show('Новый мир','<p>Начните эксперимент с новой расстановкой организмов. Текущие миры и история будут удалены.</p><label>Название мира</label><input type="text" maxlength="18" id="newName" value="Эдем-'+String(serial+1).padStart(2,'0')+'"><button class="primary" id="create">Создать мир</button>');
  $('create').onclick=()=>{serial++;title=$('newName').value.trim()||'Эдем-'+serial;worlds=[create(hash(Date.now()))];active=chosen=forkTime=0;historyList=[];filter=-1;cam={x:W/2,y:H/2};setZoom(1);playing=true;debt=0;blend=1;tracking=false;setTool('select');modal.close();refresh()}
}
function settings(){
  let w=current(),options=[['light','Освещённость',160],['rain','Поступление пищи',150],['mutation','Шанс мутации при делении',100]];
  show('Условия мира'+(worlds.length===2?(active?' B':' A'):''),options.map(([k,l,max])=>'<label><div class="row">'+l+'<b>'+w[k]+'%</b></div><input id="'+k+'" type="range" min="0" max="'+max+'" value="'+w[k]+'"></label>').join('')+'<button class="primary" id="save">Применить</button>');
  for(let [k] of options)$(k).oninput=e=>e.target.previousElementSibling.lastChild.textContent=e.target.value+'%';
  $('save').onclick=()=>{snapshot();for(let [k] of options)w[k]=+$(k).value;modal.close();toast('Условия изменены')}
}
function help(){
  show('Как исследовать мир','<p>Клетки живут по программе из восьми команд. Они используют свет, ищут пищу, питаются и отдыхают. Накопив энергию, клетка делится. Потомок иногда наследует изменённый бит ДНК.</p><p><b>Микроскоп.</b> Нажмите на клетку, чтобы прочитать её геном. Тяните поле для перемещения, меняйте масштаб колёсиком или двумя пальцами. Края мира соединены. Кнопка «Следить за клеткой» в карточке фиксирует её в центре. Потяните поле, чтобы снять фиксацию.</p><p><b>Эффект бабочки.</b> Разделите мир, выберите спираль ДНК и нажмите на одну клетку справа. Обе половины получают одинаковые случайные события. Δ показывает сумму различий в численности по видам.</p><p><b>Управление.</b> Пробел ставит время на паузу. Клавиши 1–6 выбирают инструмент. Круглая стрелка возвращает к прошлому снимку. Хранятся последние 18 снимков текущего сеанса.</p><p>Слайдеры меняют условия активного мира. Вымерший вид можно вернуть инструментом «Добавить организм».</p>')
}
const hints={pan:'Тяните, чтобы переместить поле',seed:'Выберите вид и нажмите на поле',feed:'Нажмите на поле, чтобы добавить пищу',change:'Нажмите на организм, чтобы изменить один бит ДНК',erase:'Нажмите на организм, чтобы удалить его'};
function setTool(t){
  tool=t;document.querySelectorAll('[data-tool]').forEach(b=>b.classList.toggle('picked',b.dataset.tool===t));
  $('seedPicker').hidden=t!=='seed';view.style.cursor=t==='pan'?'grab':t==='select'?'default':'crosshair';
  if(t!=='select'){chosen=0;update();toast(hints[t])}else $('notice').hidden=true
}
function clickAt(x,y){
  let i=worlds.length>1&&x>=width/2?1:0;selectWorld(i);
  let [u,v]=space(x,y,i),w=current(),c=nearest(w,u,v);
  if(tool==='select'){tracking=false;chosen=c?.id||0;update();return}
  if(tool==='pan')return;
  if(!c&&['change','erase'].includes(tool)){toast('Нажмите ближе к центру клетки');return}
  snapshot();
  if(tool==='change'){
    let old=c.dna;c.dna=core.mutate(old,hash(c.id+w.t+w.changes),100)>>>0;
    w.family[c.id]={...w.family[c.id],dna:c.dna};w.changes++;
    toast('№'+c.id+' · '+hex(old)+' → '+hex(c.dna));
  }
  if(tool==='erase'){kill(w,c);w.cells.splice(w.cells.indexOf(c),1);hover=null}
  if(tool==='feed'){
    for(let a=-1;a<2;a++)for(let b=-1;b<2;b++)w.food[grid(wrap(u+60*a,W),wrap(v+60*b,H))]=300;
    toast('Питательная среда добавлена')
  }
  if(tool==='seed'){
    $('seedPicker').hidden=true;
    if(w.cells.length<MAX)spawn(w,u,v,seedType);else toast('Достигнут предел популяции')
  }
  update()
}
let pointers=new Map(),drag=null,dist=0;
function local(e){let r=view.getBoundingClientRect();return [e.clientX-r.left,e.clientY-r.top]}
function pinch(){let [a,b]=[...pointers.values()];return Math.hypot(a[0]-b[0],a[1]-b[1])}
view.onpointerdown=e=>{
  view.setPointerCapture(e.pointerId);let [x,y]=local(e);pointers.set(e.pointerId,[x,y]);
  if(pointers.size===1)drag={x,y,...{cx:cam.x,cy:cam.y},moved:false};
  else{drag=null;dist=pinch()}
}
view.onpointermove=e=>{
  let [x,y]=local(e),i=worlds.length===2&&x>=width/2?1:0;
  if(pointers.has(e.pointerId))pointers.set(e.pointerId,[x,y]);
  if(pointers.size>=2){let d=pinch();if(dist)setZoom(zoom*d/dist);dist=d;return}
  if(drag){
    if(Math.hypot(x-drag.x,y-drag.y)>4)drag.moved=true;
    if(drag.moved){tracking=false;cam.x=wrap(drag.cx-(x-drag.x)/unit(),W);cam.y=wrap(drag.cy-(y-drag.y)/unit(),H);view.style.cursor='grabbing';hover=null}
  }else{
    hover=nearest(worlds[i],...space(x,y,i));
    view.style.cursor=tool==='pan'?'grab':tool!=='select'?'crosshair':hover?'pointer':'default'
  }
}
view.onpointerup=e=>{
  pointers.delete(e.pointerId);if(drag&&!drag.moved)clickAt(...local(e));drag=null;
  view.style.cursor=tool==='pan'?'grab':tool==='select'?'default':'crosshair';hover=null
}
view.onpointercancel=e=>{pointers.delete(e.pointerId);drag=null};view.onpointerleave=()=>hover=null;
view.onwheel=e=>{
  e.preventDefault();let [x,y]=local(e),i=worlds.length===2&&x>=width/2?1:0,[a,b]=space(x,y,i);
  setZoom(zoom*Math.exp(-e.deltaY*(e.ctrlKey?.012:.002)));let [u,v]=space(x,y,i);
  cam.x=wrap(cam.x+a-u,W);cam.y=wrap(cam.y+b-v,H)
}
prepare();resize();
const icons=sprites.map(s=>s[0].toDataURL()),mini=i=>'<img class="mini" alt="" draggable="false" src="'+icons[i]+'">';
species.forEach(([n,col],i)=>{
  for(let container of ['rows','seedPicker']){
    let b=document.createElement('button');b.innerHTML=mini(i)+n+(container==='rows'?'<i></i>':'');
    if(container==='rows'){
      b.title='Подсветить вид '+n;b.onclick=()=>{filter=filter===i?-1:i;update()}
    }else{
      b.onclick=()=>{seedType=i;$('seedPicker').hidden=true;toast(n+' · Нажмите на поле')};
    }
    $(container).append(b)
  }
});
document.querySelectorAll('[data-tool]').forEach(b=>b.onclick=()=>setTool(b.dataset.tool));
for(let b of $('speeds').children)b.onclick=()=>{
  speed=parseFloat(b.textContent);for(let q of $('speeds').children)q.classList.toggle('picked',q===b);play(true)
};
const actions={new:newWorld,help,settings,sim:()=>{if(worlds.length===2)finish();else{chosen=0;filter=-1;setTool('select');update()}},tree:()=>tree(chosen),compare:()=>{if(worlds.length===1)fork();else selectWorld(1-active)},fork,
 aWorld:()=>selectWorld(0),bWorld:()=>selectWorld(1),close:()=>modal.close(),fold:()=>fold(!folded),
 back:rewind,next:()=>{play(false);debt=0;tick();update()},pause:()=>play(!playing),less:()=>setZoom(zoom/1.25),more:()=>setZoom(zoom*1.25),level:()=>setZoom(1),fit:()=>{tracking=false;cam={x:W/2,y:H/2};setZoom(0)}};
for(let [id,fn] of Object.entries(actions))$(id).onclick=fn;
modal.onclick=e=>{if(e.target===modal){let r=modal.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close()}};
window.onkeydown=e=>{
  if(modal.open||e.ctrlKey||e.metaKey||e.altKey)return;
  if(e.code==='Space'){e.preventDefault();if(!e.repeat)play(!playing)}
  if(/^[1-6]$/.test(e.key))setTool(['select','pan','seed','feed','change','erase'][+e.key-1]);
  if(e.key==='Escape'){chosen=0;filter=-1;setTool('select');update()}
  if(e.key==='+'||e.key==='=')actions.more();if(e.key==='-')actions.less()
}
window.onresize=()=>{resize();if(width<761)fold(true)};
fold(folded);refresh();draw();
let prev=0,debt=0,lastUI=0,drawn=0;
function frame(now){
  let dt=prev?Math.min(100,now-prev):0;prev=now;
  if(!modal.open&&!document.hidden){
    if(playing){
      // Fixed simulation rate, independent display rate. A pause freezes the
      // sub-tick pose. A manual step or rewind shows the exact saved pose.
      debt+=dt*speed*.012;
      if(debt>=1){
        while(debt>=1){tick();debt--}
        blend=debt
      }else if(blend<1)blend=debt
    }
    if(now-lastUI>200){update();lastUI=now}
    // Follow display refresh. Carry the remainder on 90/120/144 Hz monitors.
    if(now-drawn>=1000/60-.65){
      draw();drawn+=Math.max(1,Math.floor((now-drawn+.65)*60/1000))*1000/60
    }
  }
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame);
