const $=id=>document.getElementById(id),esc=v=>String(v??'').replace(/[&<>"']/g,x=>'&#'+x.charCodeAt(0)+';'),iso=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,0),String(d.getDate()).padStart(2,0)].join('-'),today=()=>iso(new Date()),date=s=>new Date(s+'T12:00:00'),add=(s,n)=>{let d=date(s);d.setDate(d.getDate()+n);return iso(d)},fmt=(s,o)=>date(s).toLocaleDateString('es-ES',o),week=s=>add(s,-((date(s).getDay()+6)%7)),arr=(n,f)=>Array.from({length:n},(_,i)=>f(i)),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2)
let D={version:1,dark:matchMedia('(prefers-color-scheme:dark)').matches,days:{},habits:['Leer','Entrenar','Dormir','🚫'].map((name,i)=>({name,id:'h'+i})),books:[],ideas:[]},s=today(),tab=0,period=1,db,rev=0,dirty=false,filter='',cal=false
const request=indexedDB.open('JournalLocal1',1)
request.onupgradeneeded=()=>request.result.createObjectStore('journal')
request.onerror=()=>alert('No se pudo acceder al almacenamiento. Abre Journal en un navegador normal.')
request.onsuccess=()=>{db=request.result;let r=db.transaction('journal').objectStore('journal').get('data');r.onsuccess=()=>{if(r.result)D=r.result;draw()}}
function save(){dirty=true;let n=++rev;$('status').textContent='Guardando…';let tx=db.transaction('journal','readwrite');tx.oncomplete=()=>{if(n===rev){dirty=false;$('status').textContent='Guardado ✓'}};tx.onabort=()=>{$('status').textContent='Error de guardado';alert('No se pudo guardar. Exporta una copia desde Ajustes.')};tx.objectStore('journal').put(D,'data')}
onbeforeunload=e=>{if(dirty){e.preventDefault();e.returnValue=true}}
const day=k=>D.days[k]??={marks:{},photos:[]},get=k=>D.days[k]||{marks:{},photos:[]},active=()=>D.habits.filter(h=>!h.off)
function go(i){tab=i;cal=false;draw();scrollTo(0,0)}
function pick(k){if(!k||isNaN(date(k)))return;s=k;cal=false;draw()}
function draw(){document.body.classList.toggle('dark',!!D.dark);paint();$('theme').textContent=D.dark?'☀':'☾';$('nav').innerHTML=['Diario','Semana','Resumen','Biblioteca','Ideas'].map((n,i)=>`<button class="${tab===i?'soft':''}" onclick="go(${i})"><b>${['✎','▦','◔','▥','✧'][i]}</b>${n}</button>`).join('');$('view').innerHTML=[diary,weekly,stats,library,()=>catalog(true),settings][tab]();if($('art'))landscape()}
const palettes=[['Bosque','#33715b','#df9c50'],['Océano','#29628f','#48c7c7'],['Lavanda','#755398','#eba4b7'],['Arcilla','#a14a36','#eda346'],['Cereza','#a63563','#b69ae4'],['Grafito','#465263','#9cb0d6']]
function paint(){
let [name,a,b]=palettes[+D.palette]||palettes[0],root=document.body,st=root.style
root.classList.toggle('mist',D.mist!==false)
for(let [k,v] of Object.entries({accent:a,second:b,green:D.dark?'color-mix(in srgb,'+a+' 87%,black)':a,wash:'color-mix(in srgb,'+a+' 19%,var(--card))',rim:D.border===2?'var(--line)':'color-mix(in srgb,'+(D.border===1?b:a)+' 47%,var(--line))',paper:D.dark?'color-mix(in srgb,'+a+' 13%,#131519)':'color-mix(in srgb,'+a+' 4%,#fffdf9)',card:D.dark?'color-mix(in srgb,'+a+' 12%,#1d2024)':'#fffefa',ink:D.dark?'#f8f6f1':'#242933',muted:D.dark?'#bec5ce':'#5f6670'}))st.setProperty('--'+k,v)
}
function pref(k,v){D[k]=v;save();draw()}
function prefs(){return `<section><h2>Apariencia</h2><p>Paleta · ${(palettes[D.palette]||palettes[0])[0]}</p><div class=row>${palettes.map(([n,a,b],i)=>`<button aria-label="${n}" title="${n}" aria-pressed="${i===(D.palette||0)}" class=swatch style="background:linear-gradient(135deg,${a} 65%,${b} 65%)" onclick="pref('palette',${i})"></button>`).join('')}</div><br><label>Bordes de las tarjetas<select onchange="pref('border',this.selectedIndex)">${['Color principal','Color de contraste','Neutro'].map((n,i)=>'<option '+(D.border===i?'selected':'')+'>'+n+'</option>').join('')}</select></label><label><input type=checkbox ${D.mist!==false?'checked':''} onchange="pref('mist',this.checked)">Fondo difuminado</label><br><label><input type=checkbox ${D.dark?'checked':''} onchange="pref('dark',this.checked)">Modo oscuro</label></section>`}
let year=+today().slice(0,4),ranking=false,kind='',statusFilter=''
const labels=['Obra maestra','Sobresaliente','Bueno','Sin más','Decepción','Abandonado'],tones=['#ef9998','#f4be92','#f2df99','#c6dfa7','#a8ccdf','#bebdc6'],ranges=['90–100','80–89','65–79','50–64','1–49','Sin terminar']
function grade(x){return x.state==='Abandonado'?5:x.state==='Terminado'&&x.score?[90,80,65,50,1].findIndex(n=>+x.score>=n):-1}
function reason(x){return x.state==='En curso'?'Nota provisional · en curso':x.state==='Quiero'?'Pendiente de empezar':!x.end?'Falta fecha de fin o abandono':grade(x)<0?'Falta puntuación':labels[grade(x)]+' · '+x.end.slice(0,4)}
function card(x,short=false){
let i=D.books.indexOf(x),tone=['#8b64c6','#2985bf','#229867','#c66155'][states.indexOf(x.state)]||'#64748b',color=c=>'color-mix(in srgb,'+c+' 78%,'+(D.dark?'white':'black')+')'
return `<button class=work onclick="detailsOf(${i})">${x.img?'<img loading=lazy class=cover src="'+esc(x.img)+'" alt="">':'<span class=cover style="background:linear-gradient(145deg,'+tone+',#26334a)">'+esc(x.title.slice(0,1))+'</span>'}<span class=info><b>${esc(x.title)}</b><small>${[x.type,x.genre].filter(Boolean).map(esc).join(' · ')}</small>${short?'':`<span class=badge style="color:${color(tone)}">${esc(x.state)}</span>${x.hours?' · '+esc(x.hours)+' h':''}`}</span>${x.score?`<span class=score style="color:${color(x.score>=80?'#17ae72':x.score>=50?'#e19429':'#dc5454')}">${esc(x.score)}</span>`:'‹'.replace('‹','›')}</button>`}
function detailsOf(i){let x=D.books[i];popup(card(x)+`<p>${esc(x.start||'Sin inicio')} → ${esc(x.end||'Sin fin')}</p><p>Tier list · ${esc(reason(x))}</p><pre>${esc(x.notes)}</pre><button class=main onclick="edit(false,${i})">Editar ficha</button>`)}
function library(){
let list=D.books.filter(x=>!kind||x.type===kind),shown=list.filter(x=>!statusFilter||x.state===statusFilter)
return `<div class=row><h1>Mi biblioteca</h1><button class=main onclick="edit(false)">＋ Añadir</button></div><div class=switch><button class="${ranking?'':'active'}" onclick="ranking=false;draw()">Colección</button><button class="${ranking?'active':''}" onclick="ranking=true;draw()">Tier list</button></div><div class=chips>${['Todo','Libros','Juegos','Películas','Series'].map((t,i)=>`<button class="${kind===(types[i-1]||'')?'on':'flat'}" onclick="kind=types[${i-1}]||'';draw()">${t}</button>`).join('')}</div>${ranking?tiers(list):`<select aria-label="Estado" onchange="statusFilter=states[this.selectedIndex-1]||'';draw()">${opts(['Todos los estados',...states],statusFilter)}</select><small>${shown.length} registros · Toca una ficha para ver detalles o editarla.</small><section class=library>${shown.map(x=>card(x)).join('')||'<p>No hay obras en esta selección.</p>'}</section>`}`}
function tiers(list){
let done=list.filter(x=>grade(x)>=0&&x.end?.slice(0,4)===String(year)).sort((a,b)=>+b.score- +a.score),missing=list.filter(x=>['Abandonado','Terminado'].includes(x.state)&&(!x.end||grade(x)<0)),ongoing=list.filter(x=>x.state==='En curso')
return `<div class=row><button aria-label="Año anterior" onclick="year--;draw()">‹</button><h2>${year}</h2><button aria-label="Año siguiente" onclick="year++;draw()">›</button></div><p class=hint>${done.length} clasificadas por fecha de fin. Las terminadas necesitan nota. Las abandonadas solo necesitan fecha.</p>${labels.map((t,i)=>`<div class=rank style="--tone:${tones[i]}"><span class=letter>${'SABCD–'[i]}</span><div><div class=row><b>${t}</b><small>${ranges[i]}</small></div>${done.filter(x=>grade(x)===i).map(x=>card(x,true)).join('')}</div></div>`).join('')}${missing.length?'<section><h2>Faltan datos</h2>'+missing.map(x=>card(x,true)+'<small>'+reason(x)+'</small>').join('')+'</section>':''}${ongoing.length?'<section><h2>En curso</h2><small>Las notas son provisionales hasta que marques «Terminado» y añadas la fecha de fin.</small>'+ongoing.map(x=>card(x,true)).join('')+'</section>':''}`}

function stepDate(n){
if(!cal)return pick(add(s,n*7))
let d=date(s),v=d.getDate();d.setDate(1);d.setMonth(d.getMonth()+n)
d.setDate(Math.min(v,new Date(d.getFullYear(),d.getMonth()+1,0).getDate()))
s=iso(d);draw()
}
const symbols=Array.from('📚💪🌙🚫⚽🎯🧘🎨💧🎧📝🧠🎮🎬🌱🚴🍎🧹🪴🎹🏃📷⏰🛏️💻🌞🧩🏊🧗🦷🏀⭐'.replaceAll('\ufe0f',''))
function symbol(h){return h.photo?'<img class=habitpic alt="" src="'+esc(h.photo)+'">':esc(h.symbol||symbols[/^h[0-3]$/.test(h.id)?+h.id[1]:Math.max(0,D.habits.indexOf(h))%symbols.length])}
function choose(i){let h=D.habits[i];popup(`<h2>${esc(h.name)}</h2><div class=symbols>${symbols.map((x,j)=>`<button onclick="setSymbol(${i},${j})">${x}</button>`).join('')}</div><label class=btn>Subir imagen<input hidden type=file accept="image/*" onchange="iconPhoto(${i},this.files[0])"></label> <button onclick="manage()">Volver</button><p class=hint>La imagen se recorta en cuadrado. Para sustituirla, elige otro dibujo.</p>`)}
function setSymbol(i,j){let h=D.habits[i];delete h.photo;h.symbol=symbols[j];save();draw();manage()}
async function iconPhoto(i,f){if(!f)return;let h=D.habits[i];try{let b=await createImageBitmap(f),a=Math.min(b.width,b.height),c=document.createElement('canvas');c.width=c.height=128;c.getContext('2d').drawImage(b,(b.width-a)/2,(b.height-a)/2,a,a,0,0,128,128);b.close();h.photo=c.toDataURL('image/png');save();draw();manage()}catch{alert('No se pudo leer esa imagen. Prueba otra.')}}
let slides=[],page=0
function wrapped(demo=false){
let tag=s.slice(0,period===2?4:7),title=period===2?tag:fmt(s,{month:'long',year:'numeric'}),days=Object.keys(D.days).filter(k=>k.startsWith(tag)).sort(),books=D.books.filter(x=>x.end?.startsWith(tag)&&x.state==='Terminado').sort((a,b)=>+b.score- +a.score),hits=0,total=0
let best=D.habits.map(h=>{let last,n=0,r=0,b=0;for(let k of days){let v=get(k).marks[h.id];if(v)total++;if(v!==1)continue;hits++;n++;r=last&&add(last,1)===k?r+1:1;last=k;b=Math.max(b,r)}return {h,b,n}}).sort((a,b)=>b.b-a.b||b.n-a.n)[0]
let memories=days.filter(k=>get(k).text||get(k).photos.length||get(k).star).sort((a,b)=>Number(!!get(b).star)-Number(!!get(a).star)),photos=memories.flatMap(k=>get(k).photos),moment=memories.find(k=>get(k).text),star=books[0]
if(demo){title='Ejemplo · datos ficticios';hits=83;total=100;best={h:{name:'Leer',symbol:'📚',id:'h0'},b:12,n:22};memories=Array(18);photos=[];books=[{title:'La isla del tesoro',score:93},{title:'Viaje al centro de la Tierra',score:88}];star=books[0]}
let story=demo?'Terminé el libro en el paseo de la playa, justo antes de que empezara a llover.':moment?get(moment).text:'',frames=photos.slice(0,3).map(p=>'<img src="'+esc(p)+'">').join('')
slides=[
[title,'Tu Journal',`<b>${hits}</b> hábitos cumplidos<br>${memories.length} días con recuerdos · ${books.length} obras terminadas`],
['Tus hábitos',total?Math.round(100*hits/total)+'%':'A tu ritmo',total?`${hits} de ${total} marcas positivas<div class=track><div style="width:${hits/total*100}%"></div></div>Los días en blanco quedan fuera del cálculo.`:'Marca un hábito en Diario o Semana para ver aquí tu progreso.'],
['Tu mejor racha',best?.b?best.b+(best.b===1?' día':' días'):'Por empezar',best?.b?`${symbol(best.h)} ${esc(best.h.name)}<br>${best.n} días en total en este periodo.`:'Aquí aparecerá tu racha más larga.'],
['Tus recuerdos',memories.length+(memories.length===1?' día':' días'),`<div class=frames>${frames}</div>${story?'«'+esc(story.slice(0,210))+(story.length>210?'…':'')+'»':'Marca una entrada con ★ para destacarla aquí.'}${!demo&&moment?'<br><button onclick="openDay(\''+moment+'\')">'+fmt(moment,{dateStyle:'medium'})+' ↗</button>':''}`],
['Tu biblioteca',books.length+(books.length===1?' finalizada':' finalizadas'),star?`${star.img?'<img class=poster src="'+esc(star.img)+'">':''}${star.score?'Mejor nota · '+esc(star.score)+'/100':'Sin puntuación'}<br><b>${esc(star.title)}</b>${books.slice(1,4).map(x=>'<br>'+esc(x.title)).join('')}`:'Las obras terminadas con fecha de fin aparecerán aquí.']]
page=0;showSlide()}
function openDay(k){$('modal').close();s=k;go(0)}
function showSlide(){let [label,headline,body]=slides[page]
popup(`<div class=story style="--story:${['#49376f','#205c51','#8e3f36','#425682','#613458'][page]}"><div class=row>${slides.map((x,i)=>`<button aria-label="Página ${i+1}" class="${i<=page?'lit':''}" onclick="page=${i};showSlide()"></button>`).join('')}</div><div class=eyebrow>${slides[0][0].includes('ficticios')?'DEMO · ':''}JOURNAL WRAPPED</div>${esc(label)}<h1>${headline}</h1><div>${body}</div></div><div class=row><button ${page?'':'disabled'} onclick="page--;showSlide()">‹ Anterior</button>${page+1} / 5<button class=main onclick="${page===4?"$('modal').close()":"page++;showSlide()"}">${page===4?'Terminar':'Siguiente ›'}</button></div>`);$('modal').scrollTop=0}
function invitation(){return `<div class=invite><div class=eyebrow>✦ JOURNAL WRAPPED</div><h2>${period===2?'Tu '+s.slice(0,4):fmt(s,{month:'long',year:'numeric'})}</h2><div class=row><button onclick="wrapped()">Ver mi Wrapped →</button><button onclick="wrapped(true)">Ver demo</button></div></div>`}

function landscape(){
let g=$('art').getContext('2d'),m=date(s).getMonth(),seed=Number(s.replaceAll('-','')),r=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),phase=r()*6
let [sky,haze,far,near]=['9cbfdc fff1da 789bb6 254661','b6b3db ffe5d6 887fa7 433c69','a6d9cd fff2cc 77ae8a 225f51','f6b6c4 fff0db b78397 693f60','a8d7e3 f8edaf 90ae56 34694a','8dcfe3 ffedbd 50a7ac 185975','86cde9 fff4c3 4495b6 17546e','ed9e83 ffe0ad b56e72 613d61','dbb197 fbe8ad b68f4c 665336','ea9761 ffe0ae b65d37 5b3837','acbdcc eceadf 738996 304556','8cb4cc ffe7cc 649093 154953'][m].split(' ').map(x=>'#'+x)
g.scale(2,2)
function rect(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
function dot(x,y,a,c,b=a){g.fillStyle=c;g.beginPath();g.ellipse(x,y,a,b,0,0,7);g.fill()}
function poly(c,...p){g.fillStyle=c;g.beginPath();for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.closePath();g.fill()}
let grad=g.createLinearGradient(0,0,0,100);grad.addColorStop(0,sky);grad.addColorStop(1,haze);rect(0,0,400,120,grad)
let sun=278+r()*74,alt=19+r()*29;dot(sun,alt,29,'#fffada39');dot(sun,alt,17,r()>.5?'#fff5cf':'#ffce87')
for(let j=0;j<3;j++){let x=r()*400,y=r()*50;for(let i=0;i<6;i++)dot(x+i*9,y,14,'#ffffff38',3+r()*5)}
let light=g.createLinearGradient(0,0,275,0);light.addColorStop(0,haze+'e8');light.addColorStop(1,haze+'00');rect(0,0,280,120,light)
if(m===0||m===11){
function line(c,w,...p){g.beginPath();g.strokeStyle=c;g.lineWidth=w;g.lineJoin='round';g.lineCap='round';for(let i=0;i<p.length;i+=2)g.lineTo(p[i],p[i+1]);g.stroke()}
function peak(x,y,z){
g.save();g.translate(x,y);g.scale(z,z)
poly('#7397b4',-110,84,-68,53,-55,50,-32,23,-26,26,-15,13,-12,14,0,0,10,12,16,13,35,37,44,32,89,82)
poly('#446789',0,0,10,12,16,13,35,37,26,34,41,57,15,46,22,65,-5,50,5,21)
poly('#fff9ec',-84,66,-54,49,-32,23,-26,26,-15,13,-12,14,0,0,-12,25,-12,19,-34,44,-26,30,-40,40,-54,56,-48,47)
poly('#e3f2fa',0,0,10,12,16,13,35,37,14,18,17,26,4,11,8,27,-4,45,2,23,-5,28)
poly('#b5d3eb',44,32,75,65,56,48,57,53,43,38,34,44)
for(let i=0;i<60;i++){let a=r()*47+13,b=(r()-.53)*a*1.6;line('#ffffff55',r()*1.6,b,a,b+(b>0?1:-1)*r()*9,a+r()*9)}
g.restore()}
if(!m){peak(373,28,.94);peak(248,43,.77);peak(309,9,1.15)}
function pine(x,y,h,c){
rect(x-.6,y-h,1.2,h,c)
for(let i=0;i<11;i++){let a=y-h+i*h*.076,b=(.04+i*.012)*h
for(let d of [-1,1]){let w=b*d*(.75+r()*.45)
poly(c,x,a,x+w,a+h*.17,x+w*.53,a+h*.148,x+w*.66,a+h*.193,x,a+h*.16)
line('#dbeaf2',h*.017,x,a+h*.035,x+w*.5,a+h*.113,x+w*.84,a+h*.147)}}}
for(let j=0;j<2;j++)for(let x=0;x<400;x++){
let y=89+j*11+6*Math.cos(x/38+j)+r()*2-(m?Math.max(0,x-220)*.14:0)
rect(x,y,1,120,j?'#284e63':'#52788b')
if(x>236&&r()<.21)pine(x,y+3,(m?38:14)*r()+8,j?'#24475a':'#57778c')}
for(let x=0;x<400;x++){let y=106+5*Math.sin(x/69)-6*Math.exp(-((x-316)**2)/1500);rect(x,y,1,24,'#c7dfeb');rect(x,y+6+4*Math.cos(x/27),1,24,'#edf6fa')}
if(m){
pine(258,105,47,'#173945');pine(365,104,69,'#224856')
dot(311,101,47,'#739ab8',5)
for(let i=0;i<15;i++)dot(326+Math.sin(i*.43+phase)*6-i*.6,60-i*2.7,2+i*.34,'#ffffff40',3)
rect(321,54,9,17,'#7c4941');rect(319,53,13,4,'#563538');rect(319,52,13,2,'white')
rect(277,78,38,23,'#a95032');rect(315,78,31,23,'#68332d')
poly('#ad5938',276,80,296,60,317,80)
for(let i=0;i<10;i++)line('#4a222879',.8,277,80+i*2.2,345,80+i*2.2)
poly('#3f3542',272,82,296,58,332,58,352,82,314,82,296,65,275,84)
poly('#c2daeb',296,57,333,57,352,78,316,78)
line('#fffafa',4,272,80,296,57,333,57,352,78,316,78,296,57)
for(let i=0;i<15;i++)line('#edf9ff',1,317+i*2.3,79,317+i*2.3,79+r()*4)
function win(x,y,w){let glow=g.createRadialGradient(x,y,0,x,y,12);glow.addColorStop(0,'#ffb536aa');glow.addColorStop(1,'#ffab3400');dot(x,y,12,glow);rect(x-w/2-1,y-5,w+2,11,'#432a29');rect(x-w/2,y-4,w,9,'#ffd678');rect(x,y-4,.8,9,'#813829');rect(x-w/2,y,w,.8,'#813829');rect(x-w/2-1,y+5,w+2,1.4,'white')}
win(286,89,8);win(296,73,5);win(325,89,7);win(338,89,7)
rect(299,84,10,17,'#392933');rect(301,86,6,6,'#ffbd55');dot(306,95,.65,'#ffe584')
rect(297,100,14,2,'#674139');rect(295,102,18,1.6,'#996852')
for(let i=0;i<8;i++)dot(304-i*i*.55+(i%2?2:-2),105+i*2,1+i*.16,'#92b4cd',.75)
pine(353,111,35,'#193d4e')
}else{pine(262,108,33,'#193c55');pine(341,111,46,'#22475b')}
pine(393,118,87,'#123445');pine(379,121,55,'#1c4051')
for(let i=0;i<74;i++)dot(r()*400,r()*120,r()*1.2,'#ffffffce')
return}

let sea=[5,6,7].includes(m)
for(let j=0;j<3;j++)for(let x=0;x<400;x++){
let y=80+j*16+6*Math.sin(x/47+phase+j)+3*Math.sin(x/14+j)-Math.max(0,x-230)*(.15+.04*j)+r()*1.5
rect(x,y,1,120,[far+'90',far,near][j])}
if(sea){rect(0,83,400,38,far);for(let i=0;i<140;i++)rect(r()*400,84+r()*36,2+r()*22,.8,'#ffffff55')
for(let i=0;i<24;i++)rect(sun-18+r()*35,83+r()*35,3+r()*15,1,haze)
if(m===5){poly('#fff8e4',318,44,311,86,335,86,328,44);rect(315,57,15,7,'#c24e37');rect(313,40,20,5,near);rect(317,30,12,10,'#ffd77c');poly(near,311,31,323,23,335,31);poly(near,273,102,316,81,352,82,400,71,400,120,302,120)}
else for(let i=0;i<(m===6?3:1);i++){let x=235+i*58+r()*20,y=90+r()*16;poly(near,x-12,y,x+14,y,x+9,y+4,x-8,y+4);poly('#fffbe5',x,y-26,x,y-2,x-11,y-2);poly(haze,x+2,y-20,x+12,y-2,x+2,y-2)}
}else if([0,1,10,11].includes(m)){
if(m===0||m===1){poly(far,219,88,301,24,360,87);poly('#fcfaf1',271,47,301,24,325,49,302,40,295,49,291,39)}
for(let i=0;i<35;i++){let x=240+r()*170,y=118-(x-240)*.17,h=16+r()*46;rect(x-1,y-h,2,h,near);for(let j=0;j<4;j++){let v=y-h+j*h*.16,w=h*(.1+.024*j);poly(near,x,v,x-w,v+h*.41,x+w,v+h*.41);if(m===11||m===0)poly('#f7faf1',x,v,x-w*.62,v+h*.26,x,v+h*.2,x+w*.62,v+h*.26)}}
if(m===11){rect(285,84,38,21,'#935943');poly('#fff8eb',278,85,304,67,330,85);rect(294,89,8,9,'#ffdb78');rect(311,89,6,16,near)}
if(m===10)for(let i=0;i<8;i++)dot(r()*400,75+r()*40,86,'#fffdf338',5)
}else{
if([3,9].includes(m)){for(let t of [298,365]){rect(t,45,5,59,near);for(let i=0;i<105;i++){let a=r()*6.28,b=r()*34;dot(t+Math.cos(a)*b,48+Math.sin(a)*b*.8,4+r()*6,[near,far,m===3?'#ffc9ce':'#ffae43',sky][i%4])}}}
for(let i=0;i<130;i++){let x=r()*400,y=118+r()*13,h=r()*(m===8?32:17);rect(x,y-h,1,h,near);dot(x,y-h,1+r()*2,[haze,m===2?'#ffffff':m===4?'#ffe24b':m===8?'#efb850':sky][i%2],m===8?5:2)}}
if([0,11].includes(m))for(let i=0;i<80;i++)dot(r()*400,r()*120,r()*1.6,'#ffffffcf')
else for(let i=0;i<4;i++){let x=235+r()*130,y=10+r()*28;poly(near,x-6,y,x,y+2,x+6,y-1,x,y+4)}
}

const dates=()=>`<div class=row><button onclick="stepDate(-1)">‹</button><input style="width:auto;margin:0" aria-label="Fecha" type=date value="${s}" onchange="pick(this.value)"><button class=today title="Volver a hoy" onclick="pick(today())">Hoy</button><button onclick="stepDate(1)">›</button></div>`
function mark(k,id){let m=get(k).marks[id]||0;return `<button class="mark ${m===1?'on':''}" onclick="toggle('${k}','${id}')" aria-label="${esc(D.habits.find(h=>h.id===id).name)} ${k} ${['sin registrar','hecho','no hecho'][m]}">${['·','✓','×'][m]}</button>`}
function toggle(k,id){let m=day(k).marks;m[id]=((m[id]||0)+1)%3;save();draw()}
function diary(){let d=get(s),a=active(),n=a.filter(h=>d.marks[h.id]===1).length,b=cal?s.slice(0,7)+'-01':week(s),old=Object.keys(D.days).filter(k=>k<s&&k.slice(4)===s.slice(4)&&get(k).text)
return `<section class=hero><canvas width=800 height=240 id=art></canvas><div><b>${fmt(s,{weekday:'long'}).toUpperCase()} · ${s.slice(0,4)}</b><h1>${fmt(s,{day:'numeric',month:'long'})}</h1></div></section>${dates()}<div class=row><button class=flat onclick="cal=!cal;draw()">${cal?'Ver semana ▴':'Ver mes ▾'}</button><small>${s===today()?'Hoy':fmt(s,{weekday:'long'})}</small></div><div class=grid>${cal?'LMXJVSD'.split('').map(l=>'<small>'+l+'</small>').join('')+'<i></i>'.repeat((date(b).getDay()+6)%7):''}${arr(cal?new Date(date(b).getFullYear(),date(b).getMonth()+1,0).getDate():7,i=>{let k=add(b,i);return `<button class="${k===today()?'now':''} ${get(k).text||get(k).photos.length?'dot':''} ${k===s?'on':get(k).text?'soft':''}" onclick="pick('${k}')">${cal?'':'<small>'+'LMXJVSD'[i]+'</small>'}${+k.slice(-2)}</button>`}).join('')}</div>
<section><div class=row><h2>Hábitos</h2><small>${n} de ${a.length}</small><button class=flat onclick="manage()">Editar</button></div>${a.map((h,i)=>`<div class="row habit"><span><button class="flat iconbtn" aria-label="Cambiar dibujo de ${esc(h.name)}" onclick="choose(${D.habits.indexOf(h)})"><i>${symbol(h)}</i></button> ${esc(h.name)}</span>${mark(s,h.id)}</div>`).join('')}<small>Al tocar pasas de · sin registrar a ✓ hecho y × sin hacer.</small></section>
<section><div class=row><h2>Una línea del día</h2><button class=flat onclick="day(s).star=!get(s).star;save();draw()">${d.star?'★':'☆'}</button></div><textarea class=line rows=3 placeholder="¿Qué quieres recordar?" oninput="day(s).text=this.value;save()">${esc(d.text)}</textarea>${photos(d.photos)}<div class="row wrap"><label class=btn>＋ Foto<input hidden multiple type=file accept="image/*" onchange="attach(this,s)"></label>${['☀','♥','⚽','✦'].map(x=>`<button class=flat onclick="day(s).text=(get(s).text||'')+'${x}';save();draw()">${x}</button>`).join('')}</div></section>${old.map(k=>`<section><small>Tal día como hoy · ${k.slice(0,4)}</small><pre>${esc(get(k).text)}</pre><button onclick="pick('${k}')">Abrir recuerdo</button></section>`).join('')}`}
function photos(list){return list.map((p,i)=>`<div><img src="${esc(p)}"><button onclick="if(confirm('¿Quitar foto?')){day(s).photos.splice(${i},1);save();draw()}">Quitar</button></div>`).join('')}
function manage(){popup('<p>Toca el dibujo para personalizarlo.</p>'+D.habits.map((h,i)=>`<div class="row editrow"><button class=iconbtn onclick="choose(${i})">${symbol(h)}</button><input value="${esc(h.name)}" onchange="if(this.value.trim()){D.habits[${i}].name=this.value.trim();save();draw()}"><button onclick="D.habits[${i}].off=!D.habits[${i}].off;save();draw();manage()">${h.off?'Activar':'Archivar'}</button></div>`).join('')+`<input id=newh placeholder="Nuevo hábito"><button class=main onclick="if($('newh').value.trim()){D.habits.push({name:$('newh').value.trim(),id:uid(),symbol:symbols[D.habits.length%symbols.length]});save();draw();manage()}">Añadir</button>`)}
function popup(html){$('modal').innerHTML='<div class=row><h2>Journal</h2><button onclick="$(\'modal\').close()">Cerrar</button></div>'+html;if(!$('modal').open)$('modal').showModal()}
function weekly(){let days=arr(7,i=>add(week(s),i));return `<h1>Mi semana</h1>${dates()}<section class=scroll><table><tr><th></th>${days.map((k,i)=>'<th>'+'LMXJVSD'[i]+'<br>'+k.slice(-2)+'</th>').join('')}</tr>${active().map(h=>'<tr><td>'+symbol(h)+'<br>'+esc(h.name)+'</td>'+days.map(k=>'<td>'+mark(k,h.id)+'</td>').join('')+'</tr>').join('')}</table></section>${days.map(k=>`<label>${fmt(k,{dateStyle:'full'})}<textarea rows=2 oninput="day('${k}').text=this.value;save()">${esc(get(k).text)}</textarea></label>`).join('')}`}
function stats(){let includes=k=>period===0?k>=week(s)&&k<=add(week(s),6):k.slice(0,period===1?7:4)===s.slice(0,period===1?7:4),keys=Object.keys(D.days).filter(includes).sort(),entries=keys.filter(k=>get(k).text||get(k).photos.length||get(k).star),pics=entries.flatMap(k=>get(k).photos),done=D.books.filter(x=>x.end&&includes(x.end)&&x.state==='Terminado')
return `<div class=row><h1>Resumen</h1><button class=main onclick="if(!period){period=1;draw()}wrapped()">✦ Wrapped</button></div>${dates()}<section><div class=row>${['Semana','Mes','Año'].map((l,i)=>`<button class="${period===i?'on':''}" onclick="period=${i};draw()">${l}</button>`).join('')}</div>${period?invitation():""}<h2>${period===0?week(s)+' — '+add(week(s),6):period===1?fmt(s,{month:'long',year:'numeric'}):s.slice(0,4)}</h2><small>Solo cuentan los días marcados. La racha mide días seguidos dentro del periodo hasta la última marca.</small>${D.habits.map(h=>{let n=0,y=0,r=0,b=0,last;for(let k of keys){let m=get(k).marks[h.id];if(!m)continue;n++;if(m===1){y++;r=last&&add(last,1)===k?r+1:1;b=Math.max(r,b)}else r=0;last=k}let p=n?Math.round(y/n*100):0;return h.off&&!n?'':`<p class=row><span>${symbol(h)} ${esc(h.name)}</span><b>${n?p+'%':'—'}</b></p><div class=bar><div style="width:${p}%"></div></div><small>${y}/${n} · Racha ${r} · Récord ${b}</small>`}).join('')}</section><section><h2>${period?'Archivo del periodo':'Esta semana'}</h2><p>${entries.length} días con recuerdos · ${pics.length} fotos · ${done.length} obras terminadas</p>${done.map(x=>'<p>'+esc(x.title)+' · '+esc(x.score||'Sin nota')+'</p>').join('')}${entries.reverse().map(k=>`<details ${get(k).star?'open':''}><summary>${get(k).star?'★ ':''}${fmt(k,{dateStyle:'medium'})}</summary><pre>${esc(get(k).text)}</pre>${get(k).photos.map(p=>'<img loading=lazy src="'+esc(p)+'">').join('')}<button onclick="s='${k}';go(0)">Ver día</button></details>`).join('')}</section>`}
const types=['Libro','Videojuego','Película','Serie'],states=['Quiero','En curso','Terminado','Abandonado'],stages=['Pendiente','En proceso','Realizada'],opts=(a,v)=>a.map(x=>`<option ${v===x?'selected':''}>${esc(x)}</option>`).join('')
function catalog(idea){let list=idea?D.ideas:D.books;return `<div class=row><h1>${idea?'Ideas':'Biblioteca'}</h1><button class=main onclick="edit(${idea})">＋ Añadir</button></div>${idea?'':`<select onchange="filter=this.selectedIndex?this.value:'';draw()">${opts(['Todo',...types,...states],filter)}</select>`}${list.map((x,i)=>!idea&&filter&&![x.type,x.state].includes(filter)?'':`<section><div class=row>${x.img?'<img style="width:28%" src="'+esc(x.img)+'">':''}<div style="flex:1;padding:6px"><small>${idea?'':esc(x.type)+' · '}${esc(x.state)}</small><h2>${esc(x.title)}</h2>${x.score?esc(x.score)+'/100':''}<pre>${esc(x.notes)}</pre></div><button onclick="edit(${idea},${i})">Editar</button></div></section>`).join('')||'<p>'+(idea?'Guarda un boceto, una imagen o una idea para tu próxima página.':'Añade tu primera obra o cambia el filtro.')+'</p>'}`}
function edit(idea,i=-1){let list=idea?D.ideas:D.books,x=list[i]||{},input=(label,key,type='text',attrs='')=>`<label>${label}<input name="${key}" type="${type}" value="${esc(x[key])}" ${attrs}></label>`;popup(`<form id=editor>${input('Título','title','text','required')}${idea?'':'Tipo<select name=type>'+opts(types,x.type)+'</select>'}Estado<select name=state>${opts(idea?stages:states,x.state)}</select>${idea?'':input('Género','genre')+input('Puntuación','score','number','min=1 max=100')+input('Horas','hours','number','min=0 step=any')+input('Inicio','start','date')+input('Fecha de fin o abandono · determina el año de la tier list','end','date')}Notas<textarea name=notes>${esc(x.notes)}</textarea>${x.img?'<img src="'+esc(x.img)+'">':''}Imagen<input type=file accept="image/*" id=cover><button class=main>Guardar</button> ${i>=0?'<button type=button id=del>Eliminar</button>':''}</form>`);if(i>=0)$('del').onclick=()=>{if(confirm('¿Eliminar este registro?')){list.splice(i,1);finish()}};function finish(){save();filter='';kind='';statusFilter='';$('modal').close();draw()};$('editor').onsubmit=async e=>{e.preventDefault();let y=Object.fromEntries(new FormData(e.target));if(y.start&&y.end&&y.start>y.end)return alert('Revisa las fechas');let f=$('cover').files[0];y.img=f?await picture(f):x.img;if(!idea&&ranking&&y.end)year=+y.end.slice(0,4);if(i<0)list.unshift(y);else list[i]=y;finish()}}
async function picture(f){try{let b=await createImageBitmap(f),c=document.createElement('canvas'),r=Math.min(1,1280/Math.max(b.width,b.height));c.width=Math.max(1,b.width*r);c.height=Math.max(1,b.height*r);c.getContext('2d').drawImage(b,0,0,c.width,c.height);b.close();return c.toDataURL('image/jpeg',.8)}catch{alert('Imagen no compatible');throw Error('imagen')}}
async function attach(el,k){for(let f of [...el.files]){let p=await picture(f);day(k).photos.push(p);save();draw()}}
function settings(){return `<h1>Ajustes</h1>${prefs()}<section><h2>Datos locales</h2><p>El navegador guarda tus datos en este dispositivo. Exporta una copia antes de cambiar de dirección, actualizar o borrar datos. El archivo incluye imágenes y texto sin cifrar.</p><button class=main onclick="download()">Exportar copia</button><p>Restaurar sustituye todo el diario actual.</p><input type=file accept=".json" onchange="restore(this.files[0])"></section><section><h2>Recordatorio diario</h2><p>Descarga el aviso e impórtalo en tu calendario. Puedes desactivarlo eliminando la serie allí.</p><input type=time id=time value="21:30"><button onclick="remind()">Crear aviso de calendario</button></section><button onclick="manage()">Gestionar hábitos</button>`}
function file(name,data,type){let a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),30000)}
function download(){file('Journal-'+today()+'.json',JSON.stringify(D),'application/json')}
function remind(){let t=$('time').value;if(t)file('Journal.ics',['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Journal//ES','BEGIN:VEVENT','UID:journal-'+uid()+'@local','DTSTAMP:'+new Date().toISOString().replace(/[-:]/g,'').split('.')[0]+'Z','DTSTART:'+today().replaceAll('-','')+'T'+t.replace(':','')+'00','DURATION:PT10M','RRULE:FREQ=DAILY','SUMMARY:Journal','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:Journal','TRIGGER:PT0M','END:VALARM','END:VEVENT','END:VCALENDAR',''].join('\r\n'),'text/calendar')}
async function restore(f){if(!f)return;try{let x=JSON.parse(await f.text()),image=p=>typeof p==='string'&&/^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(p);if(x.version!==1||!Array.isArray(x.habits)||!x.habits.every(h=>/^[a-z0-9]+$/.test(h.id)&&typeof h.name==='string'&&(!h.photo||/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(h.photo)))||!Array.isArray(x.books)||!Array.isArray(x.ideas)||![...x.books,...x.ideas].every(b=>typeof b.title==='string'&&(!b.img||image(b.img))&&(!b.end||typeof b.end==='string'))||x.days.constructor!==Object||!Object.entries(x.days).every(([k,d])=>iso(date(k))===k&&d.marks.constructor===Object&&Object.values(d.marks).every(v=>[0,1,2].includes(v))&&d.photos.every(image)))throw Error();if(confirm('¿Reemplazar todos los datos con esta copia de '+Object.keys(x.days).length+' días?')){D=x;save();go(0)}}catch{alert('Copia no válida')}}
if(location.protocol!=='file:'&&'serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js')
