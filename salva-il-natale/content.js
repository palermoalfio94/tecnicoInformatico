export const DEVICES = [
  {id:'tastiera',name:'Tastiera',kind:'hardware',flow:'input',why:'È una parte fisica e invia al computer le lettere che digiti.'},
  {id:'monitor',name:'Monitor',kind:'hardware',flow:'output',why:'È una parte fisica e mostra le informazioni prodotte dal computer.'},
  {id:'microfono',name:'Microfono',kind:'hardware',flow:'input',why:'È una parte fisica e porta la voce dentro il computer.'},
  {id:'stampante',name:'Stampante',kind:'hardware',flow:'output',why:'È una parte fisica e produce una copia su carta.'},
  {id:'casse',name:'Casse audio',kind:'hardware',flow:'output',why:'Sono parti fisiche e riproducono il suono del computer.'},
  {id:'mouse',name:'Mouse',kind:'hardware',flow:'input',why:'È una parte fisica e invia movimenti e clic al computer.'},
  {id:'documenti',name:'Google Documenti',kind:'software',why:'È un programma per scrivere e formattare testi.'},
  {id:'fogli',name:'Google Fogli',kind:'software',why:'È un programma per organizzare dati e fare calcoli.'},
];
export const TASKS = [
  {id:'lettera',question:'Scrivere la lettera di invito alla festa.',options:['Google Fogli','Google Documenti','Google Presentazioni'],answer:'Google Documenti',why:'Documenti serve a scrivere testi con titoli, paragrafi e immagini.'},
  {id:'conto',question:'Calcolare i regali consegnati nelle città.',options:['Google Documenti','Google Presentazioni','Google Fogli'],answer:'Google Fogli',why:'Fogli permette di calcolare con formule e funzioni.'},
  {id:'storia',question:'Raccontare alla classe la missione con tre slide.',options:['Google Presentazioni','Google Fogli','Google Documenti'],answer:'Google Presentazioni',why:'Presentazioni organizza contenuti in diapositive.'},
  {id:'voce',question:'Registrare il messaggio vocale di Babbo Natale.',options:['Stampante','Microfono','Monitor'],answer:'Microfono',why:'Il microfono acquisisce la voce: è un dispositivo di input.'},
];
export const CITIES = [
  ['Torino',120,90,110,350],['Milano',180,160,140,500],['Bologna',90,100,80,270],
  ['Firenze',110,130,100,360],['Roma',200,180,220,620],['Napoli',150,170,160,500],
];
export const TEAMS=['Fulmini','Stelline','Renne'];
export const CELLS = {};
CITIES.forEach((r,i)=>{const n=i+2;CELLS['B'+n]=r[1];CELLS['C'+n]=r[2];CELLS['D'+n]=r[3];CELLS['F'+n]=r[4];});
export const FORMULAS = [
 ...CITIES.map((r,i)=>({cell:'E'+(i+2),label:'Regali consegnati a '+r[0],expected:r[1]+r[2]+r[3],example:`=SOMMA(B${i+2}:D${i+2})`,hint:'Il totale di una città comprende le tre squadre della stessa riga.'})),
 ...CITIES.map((r,i)=>({cell:'G'+(i+2),label:'Regali ancora da consegnare a '+r[0],expected:r[4]-r[1]-r[2]-r[3],example:`=F${i+2}-E${i+2}`,hint:'Confronta i regali previsti con quelli già consegnati nella stessa città.'})),
 {cell:'E8',label:'Totale dei regali consegnati',expected:2490,example:'=SOMMA(E2:E7)',fn:'SOMMA',hint:'Usa SOMMA sui sei totali delle città.'},
 {cell:'B9',label:'Media di Fulmini per città',expected:850/6,example:'=MEDIA(B2:B7)',fn:'MEDIA',hint:'La colonna B contiene le consegne di Fulmini.'},
 {cell:'C9',label:'Media di Stelline per città',expected:830/6,example:'=MEDIA(C2:C7)',fn:'MEDIA',hint:'La colonna C contiene le consegne di Stelline.'},
 {cell:'D9',label:'Media di Renne per città',expected:810/6,example:'=MEDIA(D2:D7)',fn:'MEDIA',hint:'La colonna D contiene le consegne di Renne.'},
 {cell:'E10',label:'Massimo dei totali per città',expected:600,example:'=MAX(E2:E7)',fn:'MAX',hint:'Cerca il valore più alto fra i sei totali delle città.'},
 {cell:'E11',label:'Minimo dei totali per città',expected:270,example:'=MIN(E2:E7)',fn:'MIN',hint:'Cerca il valore più basso fra i sei totali delle città.'},
];
export const CHECKLIST = [
 'Il titolo della festa si legge subito.',
 'Ho inserito slogan, data, orario e luogo.',
 'Ho aggiunto un’immagine natalizia e tre attività.',
 'Nel riquadro “La nostra impresa” compaiono il totale dei regali e la squadra migliore.',
 'Il testo è leggibile e le immagini non lo coprono.',
];
export const LESSONS = [
 {title:'Hardware e software',text:'L’hardware comprende le parti fisiche del computer: tastiera, monitor, microfono e stampante. Il software comprende i programmi, come Google Fogli, Documenti e Presentazioni.'},
 {title:'Input e output',text:'Input significa ingresso: tastiera, mouse e microfono portano dati nel computer. Output significa uscita: monitor, stampante e casse mostrano o riproducono i risultati. Un touchscreen svolge entrambe le funzioni.'},
 {title:'Celle, righe e colonne',text:'Le colonne hanno lettere e le righe numeri. B3 è la cella nella colonna B e nella riga 3. B2:B7 comprende tutte le celle da B2 a B7.'},
 {title:'Le formule',text:'Una formula inizia con =. Per le operazioni si usano +, -, * e /. Per esempio =F2-E2 trova quanto manca rispetto al previsto. Cambiando un dato, un vero foglio di calcolo aggiorna i risultati collegati.'},
 {title:'SOMMA, MEDIA, MIN e MAX',text:'SOMMA aggiunge i numeri; MEDIA somma i valori e divide per quanti numeri sono presenti; MIN trova il valore più piccolo; MAX trova il più grande. Esempio: con 6, 8 e 7, la somma è 21, la media è 7, il minimo è 6 e il massimo è 8. MEDIA ignora le celle vuote ma conta gli zeri.'},
 {title:'Scrivere una locandina',text:'Una locandina deve comunicare subito che cosa succede, quando e dove. Usa un titolo grande, pochi testi brevi, contrasto fra testo e sfondo e immagini che non coprono le informazioni. Grassetto e allineamento aiutano a ordinare il testo.'},
 {title:'Documenti, presentazioni e file',text:'Documenti è adatto a testi e locandine; Presentazioni a una sequenza di slide. Ogni slide dovrebbe avere un titolo e poco testo leggibile. Il PDF conserva l’impaginazione; PNG e JPG sono formati di immagine. Un documento modificabile e il PDF esportato non sono lo stesso file.'},
];
export const QUIZ_ITEMS = [
 ...DEVICES.map(d=>({key:'kind-'+d.id,label:d.name,answer:d.kind,why:d.why,section:'Hardware e software'})),
 ...DEVICES.filter(d=>d.flow).map(d=>({key:'flow-'+d.id,label:d.name,answer:d.flow,why:d.why,section:'Input e output'})),
 ...TASKS.map(d=>({key:'task-'+d.id,label:d.question,answer:d.answer,why:d.why,section:'Scegli lo strumento'})),
];
