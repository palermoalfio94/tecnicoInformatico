'use strict';
const PORT_NAMES={usbA:'USB-A',usbB:'USB-B',hdmi:'HDMI',vga:'VGA',audio:'Jack audio 3,5 mm',ethernet:'Ethernet (RJ45)'};
const CABLES={
 usb:{name:'USB · spina USB-A',ends:[null,'usbA'],why:'È la spina del cavo fisso di molte tastiere e molti mouse USB.'},
 printer:{name:'USB-A / USB-B',ends:['usbB','usbA'],why:'Collega una porta USB-B, come quella di questa stampante, a una porta USB-A del PC.'},
 hdmi:{name:'HDMI',ends:['hdmi','hdmi'],why:'Trasporta il segnale verso uno schermo con porta HDMI.'},
 vga:{name:'VGA',ends:['vga','vga'],why:'Collega una porta video VGA, riconoscibile dai 15 contatti.'},
 audio:{name:'Jack audio 3,5 mm',ends:['audio','audio'],why:'Collega l’uscita audio del PC a queste casse.'},
 ethernet:{name:'Ethernet · RJ45',ends:['ethernet','ethernet'],why:'Collega il PC alla rete attraverso una porta Ethernet.'},
};
const LINKS=[
 {device:'Mouse con filo',icon:'mouse',port:'usbA',fixed:true,cable:'usb',pcPort:'usbA',prompt:'Il mouse ha un cavo fisso. Guarda la sua spina: quale collegamento scegli per il PC?',success:'La spina USB-A del mouse va nella porta USB-A del computer.'},
 {device:'Monitor con HDMI',icon:'monitor',port:'hdmi',cable:'hdmi',pcPort:'hdmi',prompt:'Questo monitor ha la porta HDMI mostrata qui sotto. Il PC ha una porta dello stesso tipo: scegli il cavo adatto.',success:'Il cavo HDMI collega il monitor alla porta HDMI del computer.'},
 {device:'Tastiera con filo',icon:'keyboard',port:'usbA',fixed:true,cable:'usb',pcPort:'usbA',prompt:'La tastiera ha già il suo cavo. Quale spina riconosci e a quale porta del PC la colleghi?',success:'La tastiera USB usa una spina USB-A, come il mouse del primo collegamento.'},
 {device:'Stampante USB',icon:'printer',port:'usbB',cable:'printer',pcPort:'usbA',prompt:'La stampante mostra una porta USB-B quasi quadrata. Il PC ha USB-A: serve un cavo con due estremità diverse.',success:'USB-B sul lato stampante, USB-A sul lato computer. Le due estremità possono avere forme diverse.'},
 {device:'Monitor con VGA',icon:'monitor',port:'vga',cable:'vga',pcPort:'vga',prompt:'Questo secondo monitor ha soltanto la porta VGA mostrata. Quale cavo ha il connettore adatto?',success:'La VGA ha 15 contatti disposti su tre righe. Questo monitor e il PC del gioco possono collegarsi con VGA.'},
 {device:'Casse con ingresso audio',icon:'speakers',port:'audio',cable:'audio',pcPort:'audio',prompt:'Queste casse hanno un ingresso per il jack da 3,5 mm. Scegli il cavo per collegarle all’uscita audio del PC.',success:'Il jack da 3,5 mm porta il segnale audio dal PC alle casse. L’eventuale alimentazione delle casse è un collegamento separato.'},
 {device:'Router di rete',icon:'router',port:'ethernet',cable:'ethernet',pcPort:'ethernet',prompt:'Vuoi collegare il PC al router via cavo. Osserva le porte Ethernet e scegli il collegamento.',success:'Il cavo Ethernet collega il PC al router e permette lo scambio di dati sulla rete.'},
];
let cableNotice=null;
function portShape(type){
 if(type==='usbA')return '<rect x="9" y="17" width="78" height="30" rx="3"/><rect x="18" y="24" width="60" height="15" class="port-slot"/><path d="M26 27v6m12-6v6m12-6v6m12-6v6" class="port-pin"/>';
 if(type==='usbB')return '<path d="M28 9h40l12 13v34H16V22Z"/><rect x="28" y="25" width="40" height="18" class="port-slot"/>';
 if(type==='hdmi')return '<path d="M10 15h76v26L73 52H23L10 41Z"/><path d="M22 25h52v10H22Z" class="port-slot"/><path d="M26 25v10m8-10v10m8-10v10m8-10v10m8-10v10m8-10v10" class="port-pin"/>';
 if(type==='vga')return '<path d="M9 14h78l-8 39H17Z"/>'+Array.from({length:15},(_,i)=>`<circle class="port-hole" cx="${25+(i%5)*11}" cy="${23+Math.floor(i/5)*10}" r="2.3"/>`).join('');
 if(type==='audio')return '<circle cx="48" cy="33" r="24"/><circle cx="48" cy="33" r="13" class="port-slot"/><circle cx="48" cy="33" r="5" class="port-hole"/>';
 return '<path d="M14 11h68v39H65v9H31v-9H14Z"/><path d="M26 18v15m7-15v15m7-15v15m7-15v15m7-15v15m7-15v15m7-15v15" class="port-pin"/>';
}
function portSVG(type){return `<svg viewBox="0 0 96 66" role="img" aria-label="Forma del collegamento ${PORT_NAMES[type]}" class="port-svg">${portShape(type)}</svg>`;}
function cableSVG(key){
 const c=CABLES[key];
 return `<svg viewBox="0 0 280 88" class="cable-svg" aria-hidden="true"><path d="M48 44C96 4 184 84 232 44" class="cable-wire"/>${c.ends[0]?`<g transform="translate(0 11) scale(.8)">${portShape(c.ends[0])}</g>`:'<path d="M15 44h44" class="cable-wire"/>'}<g transform="translate(202 11) scale(.8)">${portShape(c.ends[1])}</g></svg>`;
}
function deviceSVG(type){
 let shape='';
 if(type==='mouse')shape='<path d="M108 29C108 5 163 8 175 20" fill="none"/><rect x="73" y="30" width="70" height="104" rx="34"/><path d="M108 31v42M76 74h65" fill="none"/><rect x="103" y="43" width="10" height="20" rx="5" class="device-accent"/>';
 if(type==='monitor')shape='<rect x="23" y="15" width="174" height="108" rx="7"/><rect x="34" y="26" width="152" height="83" class="device-screen"/><path d="M110 123v17m-36 0h72" fill="none"/>';
 if(type==='keyboard')shape='<rect x="8" y="43" width="204" height="85" rx="7"/>'+Array.from({length:30},(_,i)=>`<rect x="${18+i%10*19}" y="${54+Math.floor(i/10)*18}" width="13" height="11" rx="1" class="device-key"/>`).join('')+'<rect x="58" y="110" width="104" height="8" class="device-key"/>';
 if(type==='printer')shape='<rect x="30" y="52" width="160" height="78" rx="8"/><rect x="62" y="9" width="96" height="63"/><path d="M78 26h64m-64 15h64" fill="none"/><rect x="62" y="94" width="96" height="45" class="device-screen"/><circle cx="172" cy="71" r="5" class="device-accent"/>';
 if(type==='speakers')shape='<rect x="28" y="22" width="64" height="111" rx="7"/><rect x="128" y="22" width="64" height="111" rx="7"/><circle cx="60" cy="56" r="11" class="device-screen"/><circle cx="60" cy="100" r="21" class="device-screen"/><circle cx="160" cy="56" r="11" class="device-screen"/><circle cx="160" cy="100" r="21" class="device-screen"/>';
 if(type==='router')shape='<path d="M50 86L27 19m143 67l23-67" fill="none"/><rect x="20" y="85" width="180" height="48" rx="9"/><circle cx="43" cy="110" r="4" class="device-accent"/><circle cx="62" cy="110" r="4" class="device-accent"/><path d="M134 109h46" fill="none"/>';
 if(type==='computer')shape='<rect x="65" y="7" width="100" height="135" rx="9"/><rect x="79" y="23" width="71" height="13" class="device-screen"/><circle cx="115" cy="67" r="11" class="device-accent"/><path d="M80 108h70m-70 11h70" fill="none"/>';
 return `<svg class="device-svg" viewBox="0 0 220 150" role="img" aria-label="Disegno di ${type==='computer'?'un computer': 'una periferica'}">${shape}</svg>`;
}
function startConnections(){if(state.step!==MISSIONS.length)return;state.mode='connect';cableNotice=null;save();render();$('#task').scrollIntoView({behavior:'instant'});}
function renderConnections(){
 $('#progressText').textContent=`Livello 2 · ${linkSolved()} di ${LINKS.length} collegamenti risolti`;
 if(state.linkStep===LINKS.length){
  $('#task').innerHTML='<p class="overline">ENTRAMBI I LIVELLI COMPLETATI</p><h2>Hai esplorato il PC e collegato le periferiche.</h2><p>Scarica il riepilogo con i risultati di entrambi i livelli.</p>';
  $('#connections').innerHTML=`<div class="completion"><h2>Il tuo riepilogo finale</h2>${scoreSummary()}<p><b>Livello 1:</b> ${scoreText(solved()-state.errors.reduce((a,b)=>a+b,0))} punti · <b>Livello 2:</b> ${scoreText(linkSolved()-state.linkErrors.reduce((a,b)=>a+b,0))} punti</p>${nameField()}<div class="actions"><button class="primary" id="downloadReport">Scarica il riepilogo in PDF</button><button id="retryLinks">Riprova il livello 2 da zero punti</button><button id="returnParts">Torna ai componenti</button></div></div>`;
  $('#retryLinks').onclick=()=>{state.linkStep=0;state.linkAnswered=false;state.linkErrors.fill(0);cableNotice=null;save();render();};$('#returnParts').onclick=explore;bindReport();return;
 }
 const task=LINKS[state.linkStep],correct=state.linkAnswered;
 $('#task').innerHTML=`<p class="overline">LIVELLO 2 · COLLEGAMENTO ${state.linkStep+1} DI ${LINKS.length}</p><h2>${task.device}: quale cavo scegli?</h2><p>${task.prompt}</p>`;
 if(correct)cableNotice={type:'good',title:'✓ Collegamento riuscito! +1 punto',text:task.success};
 $('#connections').innerHTML=`<div class="connection-scene ${correct?'connected':''}"><section class="endpoint"><p class="eyebrow">LA PERIFERICA</p><h3>${task.device}</h3>${deviceSVG(task.icon)}<div class="port-preview">${portSVG(task.port)}<span>${task.fixed?'Spina del suo cavo':'Porta sulla periferica'}<b>${PORT_NAMES[task.port]}</b></span></div></section><div class="connection-wire" aria-hidden="true"><span>${correct?'✓':'?'}</span><p>${correct?'Collegato':'Scegli un cavo'}</p></div><section class="endpoint"><p class="eyebrow">IL COMPUTER DEL GIOCO</p><h3>PC con queste porte</h3>${deviceSVG('computer')}<div class="pc-ports">${['usbA','hdmi','vga','audio','ethernet'].map(port=>`<div class="pc-port ${correct&&port===task.pcPort?'port-active':''}">${portSVG(port)}<span>${PORT_NAMES[port]}</span></div>`).join('')}</div></section></div><div class="cable-feedback" id="cableFeedback" role="status">${cableNotice?`<strong>${cableNotice.title}</strong><p>${cableNotice.text}</p>`:'<strong>Osserva la forma delle porte e delle spine.</strong><p>Scegli qui sotto. Ogni risposta corretta vale +1 e ogni errore −1.</p>'}<p class="feedback-score">Totale: <b>${scoreText(totalScore())} punti</b></p><p class="feedback-score">Totale: <b>${scoreText(totalScore())} punti</b></p></div><h3 class="cables-title">I cavi disponibili</h3><div class="cable-choices">${Object.entries(CABLES).map(([id,c])=>`<button data-cable="${id}" ${correct?'disabled':''} class="cable-choice ${correct&&task.cable===id?'cable-correct':''}">${cableSVG(id)}<span>${c.name}</span></button>`).join('')}</div>${correct?'<button id="nextLink" class="primary next-link">'+(state.linkStep===LINKS.length-1?'Ho finito: guarda il riepilogo':'Collegamento successivo')+'</button>':''}<p class="connection-note">I disegni mostrano le forme principali. Le porte disponibili cambiano tra dispositivi. Alimentazione e collegamento dei dati possono richiedere cavi separati.</p>`;
 $('#cableFeedback').classList.add(cableNotice?cableNotice.type:'neutral');
 $('#connections').querySelectorAll('[data-cable]').forEach(button=>button.onclick=()=>chooseCable(button.dataset.cable));
 if($('#nextLink'))$('#nextLink').onclick=()=>{if(!state.linkAnswered)return;state.linkStep++;state.linkAnswered=false;cableNotice=null;save();render();$('#task').scrollIntoView({behavior:'instant'});};
}
function chooseCable(id){
 if(state.mode!=='connect'||state.linkAnswered||state.linkStep>=LINKS.length||!CABLES[id])return;
 const task=LINKS[state.linkStep];
 if(id===task.cable){state.linkAnswered=true;cableNotice={type:'good',title:'✓ Collegamento riuscito! +1 punto',text:task.success};}
 else{state.linkErrors[state.linkStep]++;cableNotice={type:'bad',title:'−1 punto · Questo cavo non è adatto.',text:CABLES[id].why+' Guarda di nuovo il collegamento richiesto dalla periferica: '+PORT_NAMES[task.port]+'.'};}
 save();render();announce(cableNotice.title+' '+cableNotice.text);$('#cableFeedback').scrollIntoView({behavior:'instant',block:'center'});
}
