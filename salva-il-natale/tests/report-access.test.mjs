import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import * as content from '../content.js';
import * as engine from '../engine.js';

const source=fs.readFileSync(new URL('../app.js',import.meta.url),'utf8');
const reportCode=source.slice(source.indexOf('function studyContent('),source.indexOf('function locked('));
function renderReport(state,poster=null){const ctx=vm.createContext({...content,...engine,state,poster,esc:engine.escapeHTML,fmt:String,attachmentPreview:()=>'<img alt="Locandina">'});vm.runInContext(reportCode,ctx);return vm.runInContext('({page:quaderno(),exported:studyContent()})',ctx);}
test('new and partially checked missions never expose answers or export controls',()=>{
 const s=engine.initialState();
 for(const partial of [false,true]){s.team=partial?'Elfi':'';s.quizChecked=partial;const r=renderReport(s);for(const html of [r.page,r.exported]){assert.match(html,/Prima salva il Natale/);assert.doesNotMatch(html,/2490|2\.490|SOMMA\(E2:E7\)|Un esempio corretto|download-study|print-study/);}}
});
test('all three missions unlock the complete study guide, including download',()=>{
 const s=engine.initialState();s.team='Elfi';s.quiz=Object.fromEntries(content.QUIZ_ITEMS.map(q=>[q.key,q.answer]));s.quizChecked=true;s.formulas=Object.fromEntries(content.FORMULAS.map(f=>[f.cell,f.example]));s.formulaChecked=true;s.choices={most:'Roma',least:'Bologna',team:'Fulmini'};s.posterChecks=content.CHECKLIST.map(()=>true);s.posterReflection='Il titolo è grande e leggibile.';s.posterSubmitted=true;
 assert.doesNotMatch(renderReport(s).page,/download-study/);
 const r=renderReport(s,{name:'Locandina.pdf'});assert.match(r.page,/download-study/);assert.match(r.exported,/SOMMA\(E2:E7\)/);
});
