# Esplora il case

Mini laboratorio per principianti: una foto reale del computer aperto, sette punti cliccabili, otto missioni sui componenti e sette collegamenti delle periferiche con tentativi illimitati.

Indirizzo pubblico: https://palermoalfio94.github.io/tecnicoInformatico/esplora-il-case/

## Percorso

1. Esplora tutti i sette punti: scheda madre, raffreddamento, scheda video, alimentatore, case, RAM e vano degli hard disk.
2. Nella scheda del raffreddamento è disponibile il dettaglio del processore. La CPU nella foto principale è nascosta sotto dissipatore e ventola: non viene presentata come se fosse visibile.
3. Risolvi otto missioni sui componenti. Una scelta errata spiega la funzione della parte selezionata e permette di riprovare. La missione corretta resta visibile fino al pulsante successivo.
4. Passa al livello 2, scegli i cavi per sette periferiche e scarica il PDF.

Nessun timer o classifica. Il nome per il PDF è facoltativo e resta nel browser. I progressi sono salvati nel localStorage con la chiave autonoma `esplora-il-case-v1`. Il ripristino non modifica i salvataggi di Memory Lab o di altri progetti. Si può tornare all’esplorazione durante le missioni senza perdere il punto raggiunto.

## Avvio

Aprire `index.html` con Chrome o Edge, mantenendo accanto `app.js`, `style.css` e `assets/`. Non occorrono dipendenze, installazioni o un server. Su GitHub Pages la cartella è un nuovo progetto autonomo: le altre applicazioni del repository restano invariate.

## Immagini e limiti del modello

La foto principale raffigura un esempio di PC fisso con una scheda video dedicata. Posizione e aspetto dei componenti cambiano secondo il modello. Le foto di dettaglio mostrano componenti simili, non necessariamente gli stessi della foto principale. RAM e hard disk vengono presentati con una spiegazione introduttiva della loro funzione.

- PC aperto: kallerna, pubblico dominio — https://commons.wikimedia.org/wiki/File:Computer_from_inside_018.jpg
- Scheda madre: Jacek Halicki — https://commons.wikimedia.org/wiki/File:2023_P%C5%82yta_g%C5%82%C3%B3wna_ASRock_A320M-DVS.jpg
- CPU: Eric Gaba (Sting) — https://commons.wikimedia.org/wiki/File:Intel_CPU_Core_i7_6700K_Skylake_top.jpg
- Alimentatore: Dmitry Makeev — https://commons.wikimedia.org/wiki/File:ATX_Computer_power_supply_unit.jpg
- Raffreddamento: Raimond Spekking — https://commons.wikimedia.org/wiki/File:Asus_P5PL2_-_CPU_heatsink_with_cooling_fan-5293.jpg

Le quattro foto di dettaglio hanno licenza CC BY-SA 4.0: https://creativecommons.org/licenses/by-sa/4.0/. I crediti sono presenti anche nel sito. Le immagini vengono mostrate ridimensionate senza modificare i componenti.

Riferimenti per le funzioni: materiale didattico del docente e guide introduttive Intel sulla scheda madre, alimentatore e componenti del PC:
https://www.intel.com/content/www/us/en/gaming/resources/how-to-choose-a-motherboard.html
https://www.intel.com/content/www/us/en/gaming/resources/power-supply.html
https://www.intel.com/content/www/us/en/gaming/resources/how-to-build-a-gaming-pc.html


## Aggiornamento: due livelli e punteggio

Il primo livello ha sette punti sulla foto e otto missioni: include RAM e il vano degli hard disk. Il disco non è indicato come interamente visibile: il dettaglio mostra un HDD aperto a scopo didattico.

Il secondo livello presenta la periferica a sinistra e il computer a destra. Sette missioni richiedono di scegliere tra USB-A per cavi fissi di mouse e tastiera, USB-A/USB-B per la stampante, HDMI, VGA, jack audio da 3,5 mm ed Ethernet RJ45. I disegni sono schemi introduttivi; il testo specifica quali porte hanno i dispositivi del gioco. Non tutti i dispositivi reali hanno le stesse porte.

Ogni risposta corretta alle missioni vale +1. Ogni scelta errata vale -1, anche ripetendola. Il punteggio può essere negativo. L’esplorazione è libera e non assegna punti. Le risposte già risolte si bloccano: riaprire o ricaricare la pagina non aggiunge punti. Massimo: 8 punti nel livello 1 e 7 nel livello 2, 15 complessivi. Riprovare il livello 2 azzera solo quel livello; ricominciare le missioni del livello 1 azzera entrambi i livelli.

Il riepilogo è scaricabile direttamente in PDF, senza server o librerie esterne. Contiene due pagine con totale, errori e risposte corrette per ciascuna missione. Il nome è facoltativo e rimane nel browser; viene inserito nel PDF soltanto se compilato. È disponibile già dopo il livello 1, con il secondo livello indicato come ancora in corso.

I salvataggi precedenti conservano le scoperte e le missioni corrette. Gli errori della vecchia versione non erano registrati: non vengono inventati. Un avviso nel sito e nel PDF segnala questa limitazione per le partite recuperate.

Foto aggiunte: RAM di Jacek Halicki, CC BY-SA 4.0, https://commons.wikimedia.org/wiki/File:2015_Pami%C4%99%C4%87_DDR3_1GB.jpg; HDD aperto di Evan-Amos, CC BY-SA 3.0, https://commons.wikimedia.org/wiki/File:Laptop-hard-drive-exposed.jpg. I crediti sono presenti anche nel sito.
