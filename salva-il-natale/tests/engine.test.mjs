import test from 'node:test';
import assert from 'node:assert/strict';
import {FORMULAS,QUIZ_ITEMS,CHECKLIST} from '../content.js';
import {evaluateFormula,gradeFormulas,initialState,quizDone,formulasDone,posterReady,inspectAttachment,validateState} from '../engine.js';

const valid=Object.fromEntries(FORMULAS.map(f=>[f.cell,f.example]));
function solved(){const s=initialState();s.team='Elfi';s.quiz=Object.fromEntries(QUIZ_ITEMS.map(q=>[q.key,q.answer]));s.quizChecked=true;s.formulas={...valid};s.formulaChecked=true;s.choices={most:'Roma',least:'Bologna',team:'Fulmini'};return s;}
test('all mission formulas recalculate, including ranges and dependencies',()=>{
 const g=gradeFormulas(valid);assert.equal(Object.values(g).filter(r=>r.ok).length,18);assert.equal(g.E8.value,2490);assert.equal(g.G2.value,30);assert.equal(g.G4.value,0);assert.equal(g.E10.value,600);assert.equal(g.E11.value,270);assert.ok(Math.abs(g.B9.value-141.6666666667)<1e-8);
 const edited={...valid,E2:'=B2+C2+D2+1'};assert.equal(gradeFormulas(edited).E8.value,2491);assert.equal(gradeFormulas(edited).G2.value,29);
});
test('function grading rejects copied constants and wrong function despite same output',()=>{
 assert.equal(gradeFormulas({...valid,E8:'=2490'}).E8.ok,false);assert.equal(gradeFormulas({...valid,E11:'=MEDIA(E4;E4)'}).E11.ok,false);
 assert.equal(gradeFormulas({...valid,E8:'=SUM(E2:E7)'}).E8.ok,true);
});
test('parser handles operators, decimals and semicolon arguments safely',()=>{
 assert.equal(evaluateFormula('=SOMMA(B2;C2)*2',x=>({B2:3,C2:4}[x])),14);
 assert.equal(evaluateFormula('=(1,5+2.5)/2',()=>0),2);
 for(const bad of ['=alert(1)','=globalThis.process.exit()','=1/0','=SOMMA(B7:B2)','=SOMMA(B2:B999999)'])assert.throws(()=>evaluateFormula(bad,()=>1));
 assert.equal(gradeFormulas({...valid,E2:'=E2+1'}).E2.ok,false);
 assert.equal(gradeFormulas({...valid,E2:'=G2',G2:'=E2'}).G2.ok,false);
 assert.equal(gradeFormulas({...valid,E2:'=Z99'}).E2.ok,false);
});
test('mission completion is invalidated by revisions and poster needs real attachment',()=>{
 const s=solved();assert.equal(quizDone(s),true);assert.equal(formulasDone(s),true);s.quiz['kind-tastiera']='software';assert.equal(formulasDone(s),false);s.quiz['kind-tastiera']='hardware';
 s.posterChecks=CHECKLIST.map(()=>true);s.posterReflection='Il titolo è grande e leggibile.';assert.equal(posterReady(s,null),false);assert.equal(posterReady(s,{name:'poster.pdf'}),true);s.formulas.E8='=1';assert.equal(posterReady(s,{}),false);
});
test('import validates state, trims oversized data and recomputes claimed results',()=>{
 assert.throws(()=>validateState({version:5}));const raw=solved();raw.formulaResults={E8:{ok:true,value:1}};raw.formulas.E8='=1';raw.posterChecks=[true];const s=validateState(raw);assert.equal(s.formulaResults.E8.ok,false);assert.equal(s.posterChecks.length,CHECKLIST.length);assert.equal(s.posterChecks[1],false);
});
test('attachments check actual bytes, size and accepted formats',async()=>{
 assert.equal(await inspectAttachment(new Blob(['%PDF-1.7 test'])),'application/pdf');
 assert.equal(await inspectAttachment(new Blob([Uint8Array.from([137,80,78,71,13,10,26,10])])),'image/png');
 await assert.rejects(inspectAttachment(new Blob(['<svg>no</svg>'],{type:'image/png'})));
 await assert.rejects(inspectAttachment(new Blob([])));
 await assert.rejects(inspectAttachment(new Blob([new Uint8Array(10*1024*1024+1)])));
});
