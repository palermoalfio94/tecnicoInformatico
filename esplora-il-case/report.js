/* PDF generato nel browser: nessun server, libreria esterna o finestra di stampa. */
'use strict';
function reportHex(value){
 const replacements={'’':"'",'‘':"'",'“':'"','”':'"','−':'-','–':'-','—':'-','…':'...','✓':''};
 const clean=String(value).replace(/[’‘“”−–—…✓]/g,c=>replacements[c]);
 return Array.from(clean,c=>{const code=c.charCodeAt(0);return(code<=255?code:63).toString(16).padStart(2,'0');}).join('');
}
function createReportPDF(){
 const pages=[];
 const correct1=solved(),correct2=linkSolved(),errors1=state.errors.reduce((a,b)=>a+b,0),errors2=state.linkErrors.reduce((a,b)=>a+b,0);
 const date=new Date().toLocaleString('it-IT');
 function makePage(level,questions,correct,errors){
  const commands=[];
  const text=(x,y,str,size=11,bold=false,color='0.08 0.19 0.23')=>commands.push(`BT /${bold?'F2':'F1'} ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm <${reportHex(str)}> Tj ET`);
  const line=y=>commands.push(`0.8 0.86 0.86 RG 0.7 w 44 ${y} m 552 ${y} l S`);
  text(44,791,'ESPLORA IL CASE',23,true);text(44,768,'Riepilogo delle missioni e dei collegamenti',12);
  text(44,738,'Nome: '+(state.name.trim()||'Non indicato'),11);text(44,720,'Data: '+date,10);
  text(44,678,'Punteggio totale: '+scoreText(totalScore()),26,true,'0.02 0.42 0.35');
  text(44,653,`Risposte corrette: ${correct1+correct2}  |  Errori: ${errors1+errors2}  |  Massimo: ${MISSIONS.length+LINKS.length} punti`,11);
  text(44,632,'Regola: +1 per una risposta corretta, -1 per ogni errore. Il totale puo essere negativo.',10);
  line(614);text(44,588,level===1?'Livello 1 - I componenti':'Livello 2 - I cavi delle periferiche',16,true);
  text(44,568,`${correct} di ${questions.length} missioni risolte. Punteggio del livello: ${scoreText(correct-errors.reduce((a,b)=>a+b,0))}`,11);
  text(44,534,'Missione',11,true);text(387,534,'Corrette',10,true);text(456,534,'Errori',10,true);text(510,534,'Punti',10,true);line(524);
  questions.forEach((question,i)=>{
   const y=504-i*27,ok=i<correct?1:0;
   text(44,y,(i+1)+'. '+(level===1?question.title:question.device),10);
   text(407,y,String(ok),10);text(465,y,String(errors[i]),10);text(515,y,scoreText(ok-errors[i]),10);line(y-10);
  });
  const y=level===1?258:285;
  text(44,y,'Da ricordare',14,true);
  const recap=level===1?[
   'Scheda madre: collega le parti. CPU: esegue le istruzioni.',
   'RAM: tiene temporaneamente pronti programmi e dati.',
   'Hard disk: conserva i file anche quando spegni.',
   'Alimentatore: fornisce energia. Case: ospita e protegge le parti.',
   'Ventola e dissipatore: aiutano a disperdere il calore della CPU.',
   'Grafica: prepara le immagini per il monitor.'
  ]:[
   'Mouse e tastiera del gioco: spina USB-A verso il PC.',
   'Stampante del gioco: USB-B sulla periferica, USB-A sul PC.',
   'Monitor: HDMI oppure VGA secondo le porte presenti.',
   'Casse del gioco: jack audio da 3,5 mm.',
   'Router e rete via cavo: Ethernet con connettori RJ45.',
   'Le forme e le porte disponibili cambiano secondo il dispositivo.'
  ];
  recap.forEach((str,i)=>text(44,y-23-i*17,str,10));
  if(state.legacy){text(44,113,'Partita precedente recuperata: gli errori fatti prima dell’aggiornamento',9);text(44,100,'non erano registrati e non sono inclusi nel punteggio.',9);}
  if(correct<questions.length)text(44,78,'Questo livello e ancora in corso: il riepilogo contiene i risultati disponibili.',9,true);
  text(44,48,'Attivita didattica - '+level+'/2',9);text(44,32,'palermoalfio94.github.io/tecnicoInformatico/esplora-il-case/',8);
  return commands.join('\n');
 }
 pages.push(makePage(1,MISSIONS,correct1,state.errors));pages.push(makePage(2,LINKS,correct2,state.linkErrors));
 const objects=[];const pageRefs=pages.map((_,i)=>`${5+i*2} 0 R`);
 objects.push('<< /Type /Catalog /Pages 2 0 R >>');
 objects.push(`<< /Type /Pages /Kids [${pageRefs.join(' ')}] /Count ${pages.length} >>`);
 objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>');
 objects.push('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>');
 pages.forEach((stream,i)=>{const contents=6+i*2;objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${contents} 0 R >>`);objects.push(`<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`);});
 let pdf='%PDF-1.4\n',offsets=[0];
 objects.forEach((object,i)=>{offsets.push(pdf.length);pdf+=`${i+1} 0 obj\n${object}\nendobj\n`;});
 const start=pdf.length;pdf+=`xref\n0 ${objects.length+1}\n0000000000 65535 f \n`;
 pdf+=offsets.slice(1).map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join('');
 pdf+=`trailer\n<< /Size ${objects.length+1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
 return new TextEncoder().encode(pdf);
}
function downloadReport(){
 try{
  const blob=new Blob([createReportPDF()],{type:'application/pdf'}),url=URL.createObjectURL(blob);
  const link=document.createElement('a');link.href=url;link.download='esplora-il-case-riepilogo.pdf';document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  announce('Riepilogo PDF pronto per il download.');
 }catch(_error){announce('Non è stato possibile scaricare il PDF. Riprova con Chrome o Edge.');}
}
