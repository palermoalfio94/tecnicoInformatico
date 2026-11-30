'use strict';
const $ = (selector) => document.querySelector(selector);
const STORE = 'esplora-il-case-v1';
const PARTS = {
  board: {number:1,x:18,y:39,name:'Scheda madre',job:'Collega i componenti e permette lo scambio di segnali.',look:'È la grande scheda rossa nella parte alta a sinistra. Su di lei si collegano molte altre parti.',remember:'È il punto di collegamento dei componenti.',image:'board'},
  cooling: {number:2,x:25,y:25,name:'Dissipatore e ventola',job:'Aiutano a disperdere il calore prodotto dal processore.',look:'La ventola è la parte tonda con le pale. Sotto si trova il dissipatore, una parte metallica. Ancora più sotto c’è la CPU.',remember:'La ventola raffredda: non è il processore.',image:'cooler'},
  graphics: {number:3,x:36,y:52,name:'Scheda video',job:'Prepara le immagini che il monitor mostra.',look:'In questo PC è la scheda orizzontale al centro, collegata alla scheda madre, con il corpo scuro.',remember:'Qui la grafica ha una scheda dedicata. In altri PC può essere integrata nel processore.'},
  power: {number:4,x:22,y:83,name:'Alimentatore',job:'Fornisce ai componenti l’energia elettrica necessaria per funzionare.',look:'In questa foto è la scatola metallica in basso a sinistra. Da qui partono cavi che alimentano i componenti.',remember:'Fornisce energia. Non esegue calcoli e non si apre.',image:'psu'},
  case: {number:5,x:94,y:15,name:'Case',job:'Ospita e protegge i componenti del computer.',look:'È la struttura esterna, con il telaio metallico. Qui il pannello laterale è stato tolto per vedere dentro.',remember:'Il case è il contenitore. La CPU è uno dei componenti al suo interno.'},
};
const CPU = {name:'Processore · CPU',job:'Esegue le istruzioni dei programmi, come calcoli e confronti.',look:'Nel PC della foto è nascosto sotto il dissipatore e la ventola, al punto 2. Nel dettaglio puoi vedere un esempio di CPU da vicino.',remember:'La CPU esegue le istruzioni. Il gruppo sopra di lei la raffredda.',image:'cpu'};
const IDS = Object.keys(PARTS);
const MISSIONS = [
  {target:'power',title:'Chi fornisce energia?',prompt:'Il PC ha bisogno di energia per far funzionare i suoi componenti. Trova l’alimentatore nella foto.',success:'L’alimentatore adatta l’energia della presa e la fornisce ai componenti attraverso i suoi cavi.'},
  {target:'board',title:'Chi collega le parti?',prompt:'I componenti devono scambiarsi segnali. Trova la grande scheda sulla quale si collegano.',success:'La scheda madre collega le parti del computer e permette lo scambio di segnali.'},
  {target:'cooling',title:'Chi aiuta a raffreddare?',prompt:'Il processore produce calore mentre lavora. Trova il gruppo che lo aiuta a disperderlo.',success:'Il dissipatore è metallico e disperde il calore. La ventola muove l’aria e aiuta il raffreddamento.'},
  {target:'graphics',title:'Chi prepara le immagini?',prompt:'Il monitor deve mostrare le immagini. In questo PC c’è una scheda dedicata a prepararle: dove si trova?',success:'Questa è la scheda video. Prepara le immagini che arrivano al monitor.'},
  {target:'cooling',cpu:true,title:'Dove si nasconde la CPU?',prompt:'Il processore esegue le istruzioni, ma nella foto non è visibile. Seleziona il gruppo sotto cui si trova: potrai vederne un esempio da vicino.',success:'Hai trovato il gruppo sopra la CPU. La foto di dettaglio mostra il processore: esegue le istruzioni. La ventola e il dissipatore lo raffreddano.'},
  {target:'case',title:'Chi protegge tutto?',prompt:'Trova il contenitore che ospita e protegge i componenti. Ricorda: non è il processore.',success:'Il case è il contenitore. Dentro ci sono la scheda madre, il processore e gli altri componenti.'},
];
function fresh(){return {version:1,visited:[],mode:'explore',selected:null,step:0,answered:false};}
function load(){
  const s=fresh();
  try{
    const data=JSON.parse(localStorage.getItem(STORE)||'null');
    if(!data||data.version!==1)return s;
    if(Array.isArray(data.visited))s.visited=[...new Set(data.visited.filter(id=>IDS.includes(id)))];
    if(IDS.includes(data.selected)||data.selected==='cpu')s.selected=data.selected;
    if(Number.isInteger(data.step)&&data.step>=0&&data.step<=MISSIONS.length)s.step=data.step;
    s.answered=data.answered===true&&Number.isInteger(data.step)&&data.step>=0&&data.step<MISSIONS.length&&s.visited.length===IDS.length;
    if(data.mode==='mission'&&s.visited.length===IDS.length)s.mode='mission';
    if(s.answered)s.selected=MISSIONS[s.step].cpu?'cpu':MISSIONS[s.step].target;
  }catch(_error){/* Una partita non valida riparte da valori sicuri. */}
  return s;
}
let state=load(),notice=null;
function save(){try{localStorage.setItem(STORE,JSON.stringify(state));$('#saveNotice').hidden=true;}catch(_error){$('#saveNotice').hidden=false;}}
function announce(text){$('#announcer').textContent=text;}
function solved(){return Math.min(MISSIONS.length,state.step+(state.answered?1:0));}
function progressDots(count,total){return `<div class="micro-progress" aria-hidden="true">${Array.from({length:total},(_,i)=>`<span class="${i<count?'done':''}"></span>`).join('')}</div>`;}
function componentHTML(id,compact=false){
  const p=id==='cpu'?CPU:PARTS[id];
  return `<p class="eyebrow">${id==='cpu'?'UN COMPONENTE NASCOSTO':'PUNTO '+p.number+' · IL COMPONENTE'}</p><h2 id="detailTitle" tabindex="-1">${p.name}</h2><p class="lead">${p.job}</p>${p.image&&(!compact||id==='cpu')?`<div class="detail-photo"><img src="assets/${p.image}.jpg" alt="${p.name}: foto di dettaglio di un componente simile" width="600" height="400"></div><p class="photo-note">Dettaglio di un componente simile. L’aspetto può cambiare tra PC diversi.</p>`:''}${compact?'<details><summary>Riguarda gli indizi del componente</summary>':''}<h3>Come riconoscerlo</h3><p>${p.look}</p><h3>Da ricordare</h3><p>${p.remember}</p>${compact?'</details>':''}`;
}
function feedbackHTML(){
  if(!notice)return '';
  return `<div class="feedback ${notice.type}" role="status"><strong>${notice.title}</strong><p>${notice.text}</p></div>`;
}
function render(){
  const complete=state.mode==='mission'&&state.step===MISSIONS.length;
  const task=MISSIONS[state.step];
  $('#exploreMode').classList.toggle('active',state.mode==='explore');
  $('#missionMode').classList.toggle('active',state.mode==='mission');
  $('#exploreMode').setAttribute('aria-pressed',String(state.mode==='explore'));
  $('#missionMode').setAttribute('aria-pressed',String(state.mode==='mission'));
  $('#missionMode').disabled=state.visited.length<IDS.length;
  $('#missionMode').title=state.visited.length<IDS.length?'Prima esplora tutti e cinque i punti della foto':'Inizia le sei missioni';
  $('#progressText').textContent=state.mode==='explore'?`${state.visited.length} di 5 parti scoperte · poi iniziano le missioni`:`${solved()} di 6 missioni risolte`;
  $('#gameLayout').hidden=complete;
  $('#completion').hidden=!complete;
  if(complete){renderCompletion();return;}
  $('#task').innerHTML=state.mode==='explore'?`<p class="overline">PRIMA OSSERVA</p><h2>Scopri i cinque punti sulla foto.</h2><p>${state.visited.length===5?'Hai esplorato tutte le parti! Ora puoi iniziare le missioni oppure continuare a osservare.':'Clicca i numeri, leggi che cosa fa ogni parte e guarda come riconoscerla. Dopo cinque scoperte si aprono le missioni.'}</p>`:`<p class="overline">MISSIONE ${state.step+1} DI 6</p><h2>${task.title}</h2><p>${task.prompt}</p>`;
  const selected=state.selected==='cpu'?'cooling':state.selected;
  $('#hotspots').innerHTML=IDS.map(id=>{const p=PARTS[id];return `<button class="hotspot ${state.visited.includes(id)?'visited':''} ${selected===id?'selected':''} ${state.mode==='mission'&&state.answered&&task.target===id?'correct':''}" style="--x:${p.x}%;--y:${p.y}%" data-part="${id}" aria-label="Punto ${p.number}${state.mode==='explore'&&state.visited.includes(id)?': '+p.name:''}" aria-pressed="${selected===id}" ${state.mode==='mission'&&state.answered?'disabled':''}>${p.number}</button>`;}).join('');
  if(state.mode==='mission'&&state.answered){notice={type:'good',title:'✓ Trovato!',text:task.success};}
  let html=(state.mode==='mission'?`<p class="active-mission">MISSIONE ${state.step+1} DI 6 · ${task.title}</p>`:'')+feedbackHTML();
  if(state.selected){html+=componentHTML(state.selected,state.mode==='mission');}
  else{html+=`<span class="empty-number" aria-hidden="true">${state.mode==='explore'?'01':'?'}</span><h2 id="detailTitle" tabindex="-1">${state.mode==='explore'?'Tocca un punto e guarda dentro.':'Quale punto scegli?'}</h2><p class="lead">${state.mode==='explore'?'Ogni numero ti fa scoprire una parte del computer. Non serve conoscere già i nomi.':'Clicca uno dei cinque numeri sulla foto. Se sbagli, ti spiego che cosa fa quella parte e puoi riprovare.'}</p>`;}
  if(state.mode==='explore'){
    if(state.selected==='cooling')html+='<button class="secondary" data-action="cpu">E il processore? Guarda il dettaglio</button>';
    if(state.selected==='cpu')html+='<button class="secondary" data-action="cooling">Torna al raffreddamento</button>';
    html+=progressDots(state.visited.length,5)+`<p class="small-text">${state.visited.length} di 5 parti scoperte</p>`;
    if(state.visited.length===5)html+='<button class="primary" data-action="missions">Sono pronto: inizia le missioni</button>';
  }else if(state.answered){html+=`<button class="primary" data-action="next">${state.step===MISSIONS.length-1?'Ho finito: guarda il riepilogo':'Missione successiva'}</button>`;}
  else{html+='<p class="small-text">Puoi riprovare tutte le volte che vuoi. Ogni tentativo ti aiuta a capire.</p>';}
  $('#detail').innerHTML=html;
  $('#detail').querySelectorAll('[data-action]').forEach(button=>button.onclick=()=>act(button.dataset.action));
  $('#hotspots').querySelectorAll('[data-part]').forEach(button=>button.onclick=()=>selectPart(button.dataset.part));
}
function focusDetail(){
  $('#detailTitle')?.focus({preventScroll:true});
  const box=$('#detail').getBoundingClientRect();
  if(matchMedia('(max-width: 700px)').matches||box.top<0||box.top>innerHeight/2)$('#detail').scrollIntoView({behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth',block:'start'});
}
function selectPart(id){
  if(!IDS.includes(id))return;
  if(state.mode==='mission'&&(state.answered||state.step>=MISSIONS.length))return;
  state.selected=id;
  if(state.mode==='explore'){
    if(!state.visited.includes(id))state.visited.push(id);
    notice=null;announce(PARTS[id].name+'. '+PARTS[id].job);
  }else{
    const task=MISSIONS[state.step];
    if(id===task.target){state.answered=true;if(task.cpu)state.selected='cpu';notice={type:'good',title:'✓ Trovato!',text:task.success};}
    else{notice={type:'bad',title:'Questa parte fa un altro lavoro.',text:`Hai scelto ${PARTS[id].name.toLowerCase()}. ${PARTS[id].job} Rileggi la missione e prova un altro punto.`};}
    announce(notice.title+' '+notice.text);
  }
  save();render();focusDetail();
}
function act(action){
  if(action==='missions'){
    if(state.visited.length<5)return;
    state.mode='mission';state.selected=null;notice=null;
    if(state.answered&&state.step<6)state.selected=MISSIONS[state.step].cpu?'cpu':MISSIONS[state.step].target;
  }else if(action==='next'){
    if(state.mode!=='mission'||!state.answered)return;
    state.step++;state.answered=false;state.selected=null;notice=null;
  }else if(action==='cpu'&&state.mode==='explore'){state.selected='cpu';notice=null;}
  else if(action==='cooling'&&state.mode==='explore'){state.selected='cooling';notice=null;}
  else if(action==='retry'){
    state.mode='mission';state.step=0;state.answered=false;state.selected=null;notice=null;
  }else{return;}
  save();render();
  if(action==='cpu'||action==='cooling')focusDetail();
  else{$('#task').scrollIntoView({behavior:'instant',block:'start'});$('#task h2')?.setAttribute('tabindex','-1');$('#task h2')?.focus({preventScroll:true});}
  if(state.step===6)announce('Hai risolto tutte le sei missioni. Leggi il riepilogo e prova a spiegare i ruoli con parole tue.');
}
function renderCompletion(){
  $('#task').innerHTML='<p class="overline">PERCORSO COMPLETATO</p><h2>Sei missioni, sei scoperte.</h2><p>Hai riconosciuto i componenti e il loro lavoro. Ora prova a spiegarli a voce.</p>';
  $('#completion').innerHTML=`<p class="eyebrow">✓ 6 DI 6 MISSIONI RISOLTE</p><h2>Dentro il PC, ogni parte ha un compito.</h2><p>Il computer funziona grazie al lavoro di tutte queste parti.</p><table><caption class="sr-only">Riepilogo dei componenti e delle loro funzioni</caption><tbody><tr><th scope="row">Scheda madre</th><td>Collega i componenti e permette lo scambio di segnali.</td></tr><tr><th scope="row">CPU</th><td>Esegue le istruzioni dei programmi.</td></tr><tr><th scope="row">Alimentatore</th><td>Fornisce l’energia elettrica.</td></tr><tr><th scope="row">Dissipatore e ventola</th><td>Aiutano a disperdere il calore della CPU.</td></tr><tr><th scope="row">Scheda video</th><td>Prepara le immagini per il monitor.</td></tr><tr><th scope="row">Case</th><td>Ospita e protegge i componenti.</td></tr></tbody></table><p><b>Una domanda per te:</b> se vedi una ventola dentro il PC, stai guardando il processore oppure il suo raffreddamento?</p><div class="actions"><button class="primary" id="retryMissions">Riprova le missioni</button><button id="backExplore">Torna a esplorare</button></div>`;
  $('#retryMissions').onclick=()=>act('retry');$('#backExplore').onclick=explore;
}
function explore(){state.mode='explore';notice=null;save();render();}
$('#exploreMode').onclick=explore;
$('#missionMode').onclick=()=>act('missions');
function dialog(title,content,confirmLabel,callback,cancel=true){
  $('#dialogTitle').textContent=title;$('#dialogContent').innerHTML=content;
  $('#cancelDialog').hidden=!cancel;
  $('#confirmDialog').textContent=confirmLabel;
  $('#confirmDialog').onclick=()=>{$('#dialog').close();callback();};
  $('#dialog').showModal();
}
$('#cancelDialog').onclick=()=>$('#dialog').close();
$('#help').onclick=()=>dialog('Come si gioca','<ol><li><b>Esplora:</b> premi tutti e cinque i punti sulla foto e leggi la funzione di ogni parte.</li><li><b>Guarda sotto la ventola:</b> nella scheda del raffreddamento trovi il dettaglio della CPU.</li><li><b>Missioni:</b> trova il punto giusto seguendo gli indizi. Se sbagli, puoi riprovare.</li></ol><p>I progressi si salvano soltanto in questo browser. Non servono nome o account.</p>','Ho capito',()=>{},false);
$('#reset').onclick=()=>dialog('Ricominciare questa attività?','<p>Si cancellano soltanto le scoperte e le missioni di <b>Esplora il case</b> su questo browser. Gli altri giochi restano invariati.</p>','Ricomincia',()=>{state=fresh();notice=null;save();render();announce('Nuova esplorazione pronta.');});
render();save();
