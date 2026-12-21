import {CELLS,FORMULAS,QUIZ_ITEMS,CHECKLIST} from './content.js';
export const VERSION=1;
export function initialState(){return {version:VERSION,team:'',quiz:{},quizResults:{},quizChecked:false,attempts:{},formulas:{},formulaResults:{},formulaChecked:false,choices:{},posterChecks:CHECKLIST.map(()=>false),posterReflection:'',posterSubmitted:false,updatedAt:''};}
export const escapeHTML=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function gradeQuiz(answers){return Object.fromEntries(QUIZ_ITEMS.map(q=>[q.key,{ok:answers[q.key]===q.answer,answer:q.answer,why:q.why}]));}
export function quizDone(s){return Boolean(s.team&&s.quizChecked&&QUIZ_ITEMS.every(q=>s.quiz[q.key]===q.answer));}

// Small, bounded spreadsheet parser. No eval, Function or script execution.
export function evaluateFormula(source,getCell){
 const src=String(source).trim().toUpperCase().replace(/\s/g,'');
 if(!src.startsWith('='))throw new Error('Inizia la formula con =.');
 if(src.length>180)throw new Error('La formula è troppo lunga.');
 const tokens=src.slice(1).match(/[A-Z]+[0-9]+|[A-Z]+|\d+(?:[.,]\d+)?|[()+*/:;\-]/g)||[];
 if(tokens.join('')!==src.slice(1))throw new Error('Controlla i simboli della formula.');
 let at=0,steps=0;
 const peek=()=>tokens[at];
 function take(t){if(peek()!==t)throw new Error('Controlla parentesi e separatori.');at++;}
 function atom(){if(++steps>150)throw new Error('Formula troppo complessa.');const token=tokens[at++];
  if(token==='-')return -atom();if(token==='+')return atom();
  if(token==='('){const v=expression();take(')');return v;}
  if(/^\d/.test(token||''))return Number(token.replace(',','.'));
  if(/^[A-Z]+\d+$/.test(token||''))return getCell(token);
  const names={SOMMA:'sum',SUM:'sum',MEDIA:'avg',AVERAGE:'avg',MIN:'min',MAX:'max'};
  if(names[token]){take('(');const values=[];while(peek()!==')'){
    if(/^[A-Z]+\d+$/.test(peek()||'')&&tokens[at+1]===':'){
      const start=tokens[at++];at++;const end=tokens[at++];const a=/^([A-Z]+)(\d+)$/.exec(start),b=/^([A-Z]+)(\d+)$/.exec(end||'');
      if(!b)throw new Error('L’intervallo deve avere due indirizzi di cella.');
      const col=c=>[...c].reduce((n,x)=>n*26+x.charCodeAt(0)-64,0);
      const addr=n=>{let s='';while(n){n--;s=String.fromCharCode(65+n%26)+s;n=Math.floor(n/26);}return s;};
      const ac=col(a[1]),bc=col(b[1]),ar=+a[2],br=+b[2];if(bc<ac||br<ar||(bc-ac+1)*(br-ar+1)>150)throw new Error('Controlla l’intervallo.');
      for(let r=ar;r<=br;r++)for(let c=ac;c<=bc;c++)values.push(getCell(addr(c)+r));
    }else values.push(expression());
    if(peek()===')')break;take(';');
  }take(')');if(!values.length)throw new Error('Scegli almeno una cella.');
   const sum=values.reduce((a,b)=>a+b,0);return {sum:()=>sum,avg:()=>sum/values.length,min:()=>Math.min(...values),max:()=>Math.max(...values)}[names[token]]();
  }
  throw new Error('Usa celle, operazioni, SOMMA, MEDIA, MIN o MAX.');
 }
 function product(){let n=atom();while(peek()==='*'||peek()==='/'){const op=tokens[at++],v=atom();if(op==='/'&&v===0)throw new Error('Non si può dividere per zero.');n=op==='*'?n*v:n/v;}return n;}
 function expression(){let n=product();while(peek()==='+'||peek()==='-'){const op=tokens[at++],v=product();n=op==='+'?n+v:n-v;}return n;}
 const v=expression();if(at!==tokens.length||!Number.isFinite(v))throw new Error('Controlla la formula.');return v;
}
export function calculate(formulas){const cache={},visiting=new Set(),allowed=new Set(FORMULAS.map(f=>f.cell));
 function get(cell){if(Object.hasOwn(CELLS,cell))return CELLS[cell];if(Object.hasOwn(cache,cell))return cache[cell];if(!allowed.has(cell))throw new Error('La cella '+cell+' non fa parte dei dati.');if(visiting.has(cell))throw new Error('La formula richiama se stessa, direttamente o tramite altre celle.');if(!formulas[cell])throw new Error('Completa prima la cella '+cell+'.');visiting.add(cell);try{const v=evaluateFormula(formulas[cell],get);cache[cell]=v;return v;}finally{visiting.delete(cell);}}
 return Object.fromEntries(FORMULAS.map(f=>{try{return [f.cell,{value:get(f.cell)}];}catch(e){return [f.cell,{error:e.message}];}}));
}
export function gradeFormulas(formulas){const values=calculate(formulas);
 return Object.fromEntries(FORMULAS.map(f=>{const r=values[f.cell],text=(formulas[f.cell]||'').toUpperCase();let why=r.error||'';
   if(!why&&!/[A-Z]+\d+/.test(text))why='Collega la formula alle celle della tabella.';
   const alternatives={SOMMA:'SUM',MEDIA:'AVERAGE',MAX:'MAX',MIN:'MIN'};
   if(!why&&f.fn&&!new RegExp('(?:'+f.fn+'|'+alternatives[f.fn]+')\\s*\\(').test(text))why='Qui esercitiamo la funzione '+f.fn+'.';
   if(!why&&Math.abs(r.value-f.expected)>.005)why='Il risultato non coincide: '+f.hint;
   return [f.cell,{...r,ok:!why,why}];
 }));
}
export function formulasDone(s){const graded=gradeFormulas(s.formulas);return quizDone(s)&&s.formulaChecked&&FORMULAS.every(f=>graded[f.cell].ok)&&s.choices.most==='Roma'&&s.choices.least==='Bologna'&&s.choices.team==='Fulmini';}
export function posterReady(s,poster){return Boolean(formulasDone(s)&&poster&&CHECKLIST.every((_,i)=>s.posterChecks[i])&&s.posterReflection.trim().length>=12);}
export function missionStatus(s,poster){return [quizDone(s),formulasDone(s),Boolean(s.posterSubmitted&&posterReady(s,poster))];}
export async function inspectAttachment(file){
 if(!file||file.size===0)throw new Error('Il file è vuoto.');if(file.size>10*1024*1024)throw new Error('Scegli un file di massimo 10 MB.');
 const a=new Uint8Array(await file.slice(0,16).arrayBuffer());const ascii=(start,end)=>String.fromCharCode(...a.slice(start,end));
 const type=ascii(0,5)==='%PDF-'?'application/pdf':a[0]===137&&ascii(1,4)==='PNG'&&a[4]===13&&a[5]===10?'image/png':a[0]===255&&a[1]===216&&a[2]===255?'image/jpeg':ascii(0,4)==='RIFF'&&ascii(8,12)==='WEBP'?'image/webp':null;
 if(!type)throw new Error('Carica un PDF o un’immagine PNG, JPG o WebP valida.');return type;
}
export function validateState(raw){
 if(!raw||raw.version!==VERSION||typeof raw.team!=='string')throw new Error('Questo file non è un lavoro di Salva il Natale compatibile.');
 const s=initialState();s.team=raw.team.slice(0,32);for(const q of QUIZ_ITEMS)if(typeof raw.quiz?.[q.key]==='string')s.quiz[q.key]=raw.quiz[q.key].slice(0,100);
 for(const f of FORMULAS)if(typeof raw.formulas?.[f.cell]==='string')s.formulas[f.cell]=raw.formulas[f.cell].slice(0,180);
 for(const key of ['most','least','team'])s.choices[key]=String(raw.choices?.[key]||'').slice(0,40);
 for(const k of Object.keys(s.attempts))delete s.attempts[k];for(const k of [...QUIZ_ITEMS.map(q=>q.key),...FORMULAS.map(f=>f.cell)]){const n=Number(raw.attempts?.[k]);if(Number.isInteger(n)&&n>=0)s.attempts[k]=Math.min(n,10000);}
 s.quizChecked=raw.quizChecked===true;s.formulaChecked=raw.formulaChecked===true;s.quizResults=gradeQuiz(s.quiz);s.formulaResults=gradeFormulas(s.formulas);
 s.posterChecks=CHECKLIST.map((_,i)=>raw.posterChecks?.[i]===true);s.posterReflection=String(raw.posterReflection||'').slice(0,1000);s.posterSubmitted=raw.posterSubmitted===true;return s;
}
