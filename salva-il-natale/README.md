# Salva il Natale

Tre missioni per studenti del primo anno, interamente gratuite e senza account:

- **23 dicembre:** hardware/software, input/output e scelta dei programmi.
- **24 dicembre:** laboratorio con sei città, tre squadre e formule SOMMA, MEDIA, MIN, MAX. Sono presenti anche somme e sottrazioni con riferimenti di cella. Nessun SE o riferimento assoluto.
- **25 dicembre:** creazione di una locandina con uno strumento conosciuto e caricamento del PDF o dell’immagine nel sito. Autocontrollo con lista; non viene dichiarata una valutazione automatica della qualità grafica.

Le date sono narrative: le missioni si sbloccano completando quelle precedenti, anche nella stessa lezione. Non dipendono dall’orologio del computer.

## Salvataggio e consegna

GitHub Pages ospita un sito statico: **non riceve file in un archivio condiviso del docente**. I progressi sono in localStorage e la locandina è in IndexedDB nel browser della squadra. **Scarica lavoro** esporta un JSON con risposte, progressi e allegato. **Riprendi da file** recupera il lavoro su un altro computer, ricalcolando le risposte; prima di sostituire i dati chiede conferma.

Per la consegna, lo studente invia il dossier JSON al docente attraverso il canale della classe. Il docente può importarlo nel sito. **Scarica quaderno per studiare** genera un HTML autonomo, con spiegazioni, risultati, errori da ripassare e locandina incorporata. Si apre offline ed è stampabile in PDF. Si può salvare anche un quaderno parziale.

Allegati: PDF, PNG, JPG, WebP; massimo 10 MB. Il tipo viene controllato sui primi byte. SVG ed HTML non sono accettati. L’esercizio non contiene servizi remoti né tracciamento. I file e i testi importati non vengono eseguiti come codice.

Su dispositivi condivisi scaricare il lavoro prima di premere **Nuova squadra**. Se il salvataggio del browser è disabilitato, compare un avviso.

## Risultati per il docente

Consegne per città: Torino 320, Milano 480, Bologna 270, Firenze 340, Roma 600, Napoli 480. Totale: **2490**. Mancano rispettivamente **30, 20, 0, 20, 20, 20**, totale **130**.

Fulmini: totale **850**, media **141,666…**; Stelline: totale **830**, media **138,333…**; Renne: totale **810**, media **135**. Massimo per città: **600**, Roma. Minimo: **270**, Bologna. Squadra migliore: **Fulmini**.

Esempi: E2 `=SOMMA(B2:D2)`, G2 `=F2-E2`, E8 `=SOMMA(E2:E7)`, B9 `=MEDIA(B2:B7)`, C9 `=MEDIA(C2:C7)`, D9 `=MEDIA(D2:D7)`, E10 `=MAX(E2:E7)`, E11 `=MIN(E2:E7)`.

Il laboratorio interpreta formule tramite un parser limitato: niente eval, esecuzione JavaScript o formule arbitrarie. Per i riepiloghi richiede la funzione oggetto dell’esercizio e riferimenti a celle, non costanti numeriche copiate. Le dipendenze si ricalcolano e i riferimenti circolari vengono segnalati.

## Avvio e verifica

Servire la radice del repository via HTTP (i moduli JavaScript richiedono un server): `python -m http.server 8765`. Aprire `/salva-il-natale/`.

Test della logica: `node --test salva-il-natale/tests/engine.test.mjs` dalla radice del repository.

Non richiede build o librerie esterne. I lavori degli studenti non sono versionati nel repository.
