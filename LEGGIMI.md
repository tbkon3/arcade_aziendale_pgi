# Vendicatori d’ufficio · Arcade

Il minisito ospita partite e tornei privati su un computer del gruppo. Usa un solo processo Node con SQLite locale. Il pacchetto LAN contiene il gioco, il server, i test e il file privato dei codici. Riservalo a chi gestisce il server.

## Avvio in Windows

1. Estrai tutta la cartella su un disco locale del PC che farà da server. Serve Node.js con il modulo integrato node:sqlite. La versione provata è la 22.20.0. Non devi installare pacchetti npm.
2. Fai doppio clic su **AVVIA.cmd**. Per provare il sito solo sul tuo computer premi Invio. Per giocare con i colleghi connettiti prima alla VPN e scegli il numero dell'indirizzo IPv4 corrispondente alla VPN. Lascia aperta la finestra del server.
3. Il browser apre il minisito. Per il primo accesso scegli **Registrati** e usa il codice **Primo amministratore** che compare nella finestra del server. È monouso. Scegli un soprannome e una password dedicata al gioco, di almeno otto caratteri.
4. Passa ai colleghi soltanto l'indirizzo mostrato e il codice **Invito colleghi**. Usa **Admin → Mostra il codice** per ritrovarlo. L'invito rimane fisso dopo gli aggiornamenti. I profili già creati rimangono validi.
5. Se hai cominciato in locale, arresta il server con Ctrl+C prima di riavviarlo sulla VPN. Gli account e i tornei si conservano. Quando cambia indirizzo è necessario rifare l'accesso. Il percorso dopo l'indirizzo nei link dei tornei rimane valido.

Il PC deve restare acceso e raggiungibile. Chi è connesso alla VPN apre il link nel browser. Su telefoni e tablet è consigliato lo schermo orizzontale. Se la connessione non riesce, verifica con chi gestisce la rete che la VPN consenta il traffico fra dispositivi e l'accesso alla porta TCP 8787 del PC ospitante. Non aprire la porta su Internet.

## Party Mode · TV e telefoni

Per una festa in LAN avvia il server sull’indirizzo della rete aziendale raggiungibile dai telefoni. Usa lo stesso indirizzo anche sullo schermo, altrimenti il QR punterà alla macchina sbagliata. Non scegliere il solo indirizzo locale 127.0.0.1. Il PC della TV può essere diverso dal server.

1. Sul PC collegato alla TV seleziona **Apri TV** nella home. La partita si apre in una nuova scheda sullo stesso PC. Puoi anche aprire direttamente **/tv**, per esempio `http://10.10.10.60:8787/tv` se questo è l’indirizzo scelto in avvio. Per la sala usa un browser o un profilo senza account personale aperto.
2. Un admin scansiona il primo QR dal proprio telefono, accede, assegna un nome alla sala e conferma. In alternativa può inserire le sei cifre nella sezione **Regia · Abbina una TV** di **/party**. Il primo codice dura cinque minuti. L’autorizzazione TV dura dodici ore e si azzera riavviando il server.
3. Sulla TV premi una volta **Attiva audio** per l’audio e lo schermo intero. I giocatori scansionano il nuovo QR oppure inseriscono il codice giocatori su **/party**. Occorre un account Arcade. Per i nuovi utenti resta necessario l’invito. I codici della sala non sono inviti.
4. Sul telefono che ha la stella apri **Regia** e scegli la modalità prima della selezione dei lottatori. Cambiare programma azzera le scelte. Puoi trasferire la regia, togliere chi è uscito, mandare in onda un’esibizione o, dopo un match, la classifica e i premi comici della sala.
5. Ognuno sceglie il personaggio, lo scenario quando consentito e l’eventuale costume sbloccato, poi preme **Pronto**. Nelle modalità libere la regia può avviare il timer o partire subito quando tutti sono pronti. Allo zero gli indecisi ricevono un personaggio libero. Chi arriva a ingressi chiusi entra in curva. In **Re della collina** si accoda automaticamente.
6. Ruota il telefono. Identificati con il numero, il simbolo e il colore del gamepad. Nella rissa **Dove sono?** accende un faro sul lottatore. **Vedi ring** mostra anche lo scontro. Lascia il browser aperto in primo piano e, in caso di interruzione, riapri la stessa sala dallo stesso account. In rissa dopo 15 secondi di disconnessione si viene eliminati.
7. Per una seconda TV apri **/tv** sull’altro dispositivo. In fase di abbinamento scegli una sala indipendente o **Duplica**. Per chiudere una sala terminati i match, accedi a **/party** come admin e apri il pannello di abbinamento. La chiusura disassocia tutte le TV della sala.

### Modalità in regia

- **Contro il PC** e **Duello** usano rispettivamente uno e due controller. Nel primo caso scegli avversario e difficoltà. I risultati contro il PC contano come allenamento.
- **Rissa reale** ammette fino a 14 lottatori complessivi, con bot manuali o casuali e ingresso simultaneo o a ondate. Per 14 persone imposta zero bot.
- **Guerra tra reparti** richiede almeno quattro lottatori. I giocatori scelgono Arancio o Blu. Il PC bilancia i posti dei bot. Il fuoco amico è disattivato. La vittoria conta anche per chi ha subito un KO. Chi si ritira o supera i 15 secondi di disconnessione mentre è ancora in gioco perde il credito per la vittoria.
- **Boss aziendale** accetta da 1 a 13 giocatori contro un unico bot gigante, con vita proporzionata al gruppo.
- **Re della collina** tiene in campo il vincitore e rimette lo sconfitto in coda. Il telefono mostra la posizione in coda anche durante il match. Chi passa in curva e poi rientra si mette in fondo.
- **Torneo** usa un torneo già avviato con gli spettatori abilitati. La regia segue un incontro alla volta. Solo gli assegnatari giocano. Il server salva i risultati e aggiorna tabellone e podio. Nel torneo e in Re della collina le due conferme avviano automaticamente un conto alla rovescia di 4 secondi.
- **Curva** permette a chi aspetta e agli eliminati di inviare reazioni. Nelle risse si vota ogni 16 secondi fra caffè (+40 super), torta (+65 vita) e turbo (6 secondi). Vale l’ultimo voto di ogni account. La regia può disattivare la curva. Nei tornei reazioni e voti sono esclusi.

### Controller e rete

Il menu **Gamepad** salva nel profilo joystick o croce, lato, dimensioni, posizione e vibrazione. Un gamepad fisico può essere collegato al dispositivo del giocatore. Usa il primo gamepad riconosciuto dal browser. La TV resta un display. Alcune funzioni, fra cui il blocco dello spegnimento e il gamepad fisico, dipendono da dispositivo, browser e disponibilità di HTTPS. Il touch funziona anche sulla LAN HTTP. Se il telefono usa una rete ospiti isolata, verifica prima di tutto che possa aprire la home del gioco.

La classifica e i premi di sala durano per la sessione. Il profilo, i tornei e i risultati continuano a usare lo stesso SQLite. I QR vengono generati sul server locale con QRCode di Kazuhiko Arase, incluso in `vendor/QRCode` con licenza MIT. Non servono servizi esterni.

## Una partita

Dopo la registrazione puoi modificare nome e avatar in **Profilo**. Le ultime 25 partite in rete e i totali sono personali. I nomi, i risultati dei tornei e le dirette sono visibili agli iscritti. Per il gioco sulla stessa tastiera basta il profilo che ospita la sessione.

- **Contro il PC** permette di scegliere entrambi i lottatori e la difficoltà.
- **Sfida un collega** propone la stessa tastiera oppure un duello in rete. Per la rete copia il link della stanza. La scelta del ritratto conferma il giocatore. Quando entrambi hanno scelto parte la sfida.
- **Rissa in ufficio** è un tutti contro tutti per 2–14 lottatori. Ogni collega usa il proprio dispositivo. Puoi aprire la stanza dalla home LAN o condividerne il link prima di scegliere il personaggio.

### Configurare una rissa

1. **Posti LAN** indica il massimo di persone, te incluso. Indica quanti **Bot fissi** vuoi aggiungere e crea la stanza. In alto, **01 · Scegli il tuo personaggio** mostra i lottatori disponibili. Il tuo avrà la targhetta **TU**. Chi guida la stanza può aprire **02 · Avversari bot** e riservare i ritratti anche prima di scegliere il proprio personaggio, senza avviare il timer. I bot rimanenti vengono sorteggiati tra i personaggi liberi, senza doppioni.
2. Con 5 posti LAN e 3 bot, se arrivano solo 3 persone, **Gioca con chi c’è** avvia una rissa da 6. **Riempi i posti vuoti** porta i bot a 5 per arrivare a 8. **Aspetta tutti** rinvia il timer finché non arrivano gli altri 2 colleghi.
3. **Ingresso sul ring** fa entrare tutti subito o a ondate ogni 0,75 secondi in ordine casuale. Con ondate da 2 entrano due avversari alla volta. Ognuno combatte per sé.
4. La prima scelta di un collega avvia il conto alla rovescia di **15 secondi** quando ci sono abbastanza partecipanti. Se scendete sotto il minimo, il timer si azzera. **Pronto** comunica la tua scelta senza anticipare il via. Allo zero chi non ha scelto riceve un personaggio libero.

In alto leggi i partecipanti totali, i colleghi connessi sul totale partito e il numero di bot. **Sul ring** conta i lottatori in campo, divisi fra umani e bot. Gli altri sono in attesa di entrare o eliminati. Gli spettatori hanno un contatore separato.
- **Dirette** elenca le partite in rete in corso. Usa **Guarda** o copia un link da spettatore. Lo spettatore può entrare anche a metà, senza occupare un posto. Durante la partita il contatore in alto copia il link della diretta. Per trasmettere un allenamento o un duello sulla stessa tastiera premi **Trasmetti**. Il server distribuisce gli input del gioco, senza webcam, microfono o cattura dello schermo. Non viene creato un archivio video.

Le partite libere restano disponibili durante tutti i tornei. Ogni profilo può occupare un posto di gioco in rete alla volta. Se arriva un incontro mentre ti alleni, un avviso ti rimanda a Tornei. Il server non spedisce messaggi esterni.

### Prima di entrare sul ring

Scegli un personaggio per ascoltare la sua battuta d’ingresso. In rete puoi vedere la posa di ciascun collega passando sul suo ritratto con il puntatore. Il doppiaggio parte quando il server conferma la tua scelta. Puoi cambiare personaggio durante il conto alla rovescia della rissa.

Durante l’attesa prova a tenere in aria la tazza. Fai clic o tocca il riquadro del caffè per lanciarla, poi toccalo di nuovo quando la tazza scende e compare **Ora!**. Ogni rimbalzo fa salire il contatore. Il record è locale e dura finché resti nella pagina. Il mini-gioco si interrompe da solo all’inizio della partita e non modifica il risultato o il timer.

Nei duelli i colleghi reagiscono ai colpi sullo sfondo. Ogni personaggio ha un effetto personale, dai vinili alle palline da tennis. Nella rissa gli effetti speciali dei KO personali sono visibili solo a chi li ottiene. Dalla home apri **Effetti** per modificare l’intensità della vibrazione e ridurre animazioni, zoom e lampi a schermo intero. Le preferenze si salvano su quel browser.

### Arene e mosse

In **Admin** scegli la regola per PC, tastiera condivisa, duello in rete, rissa e tornei. Ogni torneo può ereditare la regola oppure adottarne una propria. Le stanze già create conservano la regola iniziale.

- In alternanza, scegli l’arena insieme al personaggio. Si gioca la prima scelta nei round dispari e la seconda nei pari. In rissa lo sfondo cambia ogni 25 secondi seguendo i giocatori umani.
- In alternativa puoi usare solo la prima scelta, le arene personali, un’arena fissa o un sorteggio che esaurisce tutte le 14 ambientazioni prima di ripetersi.
- Con **Salsa Dolce**, usa I per il velociraptor e S + I per il muletto. Per il secondo giocatore usa 4 oppure ↓ + 4. In palestra il muletto è sul tasto O.
- Con **Muti-Kick**, la super chiama per nome il personaggio avversario. In palestra puoi sceglierlo dal menu **Chi chiama Barbara?**. In rissa il nome è quello del primo bersaglio colpito. Se nessuno risponde, la chiamata va a vuoto.
- **Sfide costume**. Completa tre partite con lo stesso lottatore per sbloccare il suo costume. Contano anche le sconfitte. Vale ogni partita in rete completata e il giocatore 1 in allenamento, contro il PC o sulla stessa tastiera. La palestra permette di provare i 14 costumi e non assegna progressi. Nel profilo puoi scegliere quale indossare e usare **Provoca!** per vedere il tuo avatar in azione.
- **Il mio palmarès** distingue rete e allenamento. Il server raccoglie i risultati in rete, mentre gli allenamenti sono comunicati dal browser. Le statistiche precedenti all’aggiornamento includono solo i dati che erano già stati salvati. I progressi di MY8 e le preferenze esistenti restano validi.
- In rissa entrano fino a 14 lottatori. Le super sono visibili anche in diretta agli spettatori.

### Voci

In **Palestra** scegli un personaggio e premi **Ascolta la voce**. Ogni pressione passa alla battuta successiva fra ingresso, provocazione, mossa finale e vittoria. **M** attiva e disattiva l'audio. Se guardi una diretta, premi **Attiva audio** per iniziare ad ascoltare.

I 14 personaggi usano profili vocali sintetici, con voci femminili per Regina delle Call, Muti-Kick, Papa-Faldone e Baldolomiti. Nella rissa senti il tuo ingresso, la tua super e la battuta finale del vincitore. La musica si abbassa durante il parlato.

Le clip italiane sono incluse nel gioco in `js/doppiaggio.js`. Le registrazioni originali usano [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M). La speciale e la provocazione di Lescio usano una voce italiana di fantasia creata con Sound. Per avvicinare il timbro delle altre battute abbiamo rimontato le registrazioni esistenti. L’ultima parola dell’ultimate proviene dalla speciale. L’ultimate di Baldo «Valanga di stand!» usa una voce di fantasia dedicata, creata con Sound. Le clip non riproducono le voci reali dei colleghi. In partita non servono servizi esterni o modelli da installare. Se una clip non è riproducibile, il gioco prova le voci italiane locali disponibili sul dispositivo.

### Comandi

Apri **Profilo → Personalizza tasti** oppure **Comandi → Personalizza tasti**. Seleziona un comando e premi il nuovo tasto. Se è occupato, i due comandi si scambiano. Esc annulla la selezione. Premi **Salva tasti** per usare la configurazione dal prossimo ingresso in partita, anche su un altro computer. Per tornare ai valori iniziali scegli **Ripristina** e poi **Salva tasti**.

G1 vale in palestra, contro il PC, in LAN, nei tornei e nella rissa. G2 si usa solo sulla stessa tastiera ed è salvato nello stesso profilo. La tastiera usa la posizione fisica dei tasti. M, P, Esc, Invio e Backspace sono riservati. In palestra le scorciatoie di combo e muletto si spostano se occupate. Le indicazioni seguenti descrivono i comandi predefiniti.

| Azione | PC e rete | Secondo sulla tastiera |
|---|---|---|
| Muoviti | A, D | Frecce sinistra e destra |
| Salta | W | Freccia su |
| Para | S | Freccia giù |
| Pugno | J | 1 |
| Calcio | K | 2 |
| Speciale | L | 3 |
| Ultimate con energia piena | I | 4 |
| Provocazione | U | 5 |

Prova J → J → K → L. M controlla l'audio. P mette in pausa le partite libere a due e contro il PC. La modalità sulla stessa tastiera richiede una tastiera fisica. Per le altre modalità su touch appaiono i pulsanti virtuali durante lo scontro.

### Impostare il timer della rissa

In **Admin → Modifica attesa** scegli da 1 a 120 secondi e premi **Salva attesa**. Il valore viene salvato in SQLite e vale per tutte le risse, comprese le stanze già aperte prima della prima scelta. I conti alla rovescia in corso mantengono la loro scadenza. Anche la rivincita usa il valore aggiornato.

### Come orientarti nella rissa

Segui la freccia arancione **SEI TU** e il cerchio sotto i piedi. Il ritratto in alto mostra il tuo lottatore, la vita e la carica della super. Se entri a ondate, **ENTRI QUI** anticipa la tua posizione negli ultimi 3 secondi di attesa. A ogni ingresso hai **4 secondi di scudo**. Puoi muoverti e scattare, ma i colpi si attivano solo al termine della protezione.

Muoviti con WASD o le frecce. Tieni premuto J o K per ripetere pugni o calci. Se lasci i tasti di direzione orizzontale, il personaggio si gira verso un bersaglio a portata. L esegue un lancio a distanza, I colpisce ad area con la super carica, U para e la barra spaziatrice fa scattare. Su touch puoi tenere premuti i pulsanti. Ogni KO restituisce fino a 50 punti vita su 500. Dopo 75 secondi l'area si restringe. Vince chi resta in piedi. A 150 secondi contano la vita e poi i KO.

Con la barra piena, **I** colpisce anche dietro e nelle corsie vicine. L’ellisse mostra la zona colpita. La super infligge 160 danni da vicino e scende fino a 100 al bordo. Per i bot i valori sono 115 e 72. Il numero sopra ogni bersaglio mostra la potenza del colpo. La parata e il breve recupero da un pugno non fermano la super. Restano efficaci lo scudo iniziale, lo scatto e la breve protezione dopo una super.

## Organizzare un torneo

Apri **Admin → Crea torneo**. Scegli nome, capienza da 2 a 64, formato ed eventuali parametri dei gironi. Condividi il link del torneo. Ogni collega già registrato preme **Iscriviti**. L'admin può partecipare, intervenire sulle iscrizioni e modificare la formula prima di avviare.

- **Eliminazione diretta**. Puoi sorteggiare gli iscritti o usare l’ordine di iscrizione per assegnare le teste di serie. Il server assegna i passaggi gratuiti necessari.
- **Gironi e fase a eliminazione diretta**. Imposta il massimo di persone per girone da 2 a 12 e quanti passano per girone. I gruppi sono bilanciati, con sola andata oppure andata e ritorno. Per 13 iscritti con 4 posti e 2 qualificati, i gruppi sono 4, 3, 3, 3 e passano in 8. Se non ci sono abbastanza persone per ottenere almeno due qualificati e una vera selezione, modifica la formula prima di riprovare.
- La classifica ordina per vittorie, poi per vittorie negli scontri fra i pari merito e differenza round. In caso di ulteriore parità vale l'ordine iniziale. L’arancione indica la zona qualificazione corrente.

### Regole della partita

Scegli da 1 a 5 round da vincere, per un massimo di 1, 3, 5, 7 o 9 round decisivi. La regola iniziale è 2 su 3. Puoi scegliere valori diversi per gironi, semifinali e finale. Per una pausa pranzo prova gironi a round secco, semifinali a due vittorie e finale a tre. A tempo scaduto contano la vita residua e poi i punti del singolo round. In parità assoluta decide un sorteggio sincronizzato.

L’admin può anche impostare durata (15–99 secondi), vita (500–2.000), carica iniziale della super (0–100%), mantenimento della carica, parata arretrando, possibilità di scegliere lo stesso personaggio, spettatori, scenari e tempo di riconnessione (10–180 secondi). Le impostazioni del torneo non modificano le partite libere.

Con **Avvia torneo** le iscrizioni si chiudono. La piattaforma genera gli incontri con i rispettivi link. I giocatori vedono **Gioca ora** nella home e nei dettagli del torneo. Il tabellone si aggiorna automaticamente, senza dover inserire risultati. I duelli ufficiali non prevedono la pausa. L'accesso da giocatore è limitato ai due assegnatari. Se sono abilitati gli spettatori, un collega può entrare in diretta. Il tabellone mostra il nome utente, il lottatore e il costume scelto in ciascuna partita, insieme ai round vinti.

In un duello, chi chiude la scheda ha di norma 60 secondi per riaprire lo stesso link con lo stesso account. Se non rientra l'altro vince a tavolino. Se si disconnettono entrambi, alla scadenza l'incontro ufficiale torna disponibile. **Esci** durante il duello comporta rinuncia immediata dopo conferma. In una rissa il gioco prosegue durante una perdita di connessione. Dopo 15 secondi il posto viene eliminato se il giocatore non rientra.

Per un assente prima dell'inizio usa **Gestisci** nella scheda della partita e conferma la vittoria a tavolino. Questa azione assegna al vincitore tutti i round richiesti e all’avversario zero e può far avanzare il tabellone. Non c'è scadenza per chi non si presenta al primo collegamento. **Annulla torneo** interrompe le partite di quel torneo conservando i risultati già registrati.

## Celebrazioni e podio

Alla fine di un incontro il vincitore festeggia per 3 secondi. Anche gli spettatori vedono la scena. Seleziona **Continua** o premi Esc per andare subito ai risultati.

La finale del torneo prevede una premiazione di circa 5 secondi con coppa e podio. Il tabellone mostra il podio anche dopo la chiusura del torneo. **Rivedi la premiazione** ripete la scena senza modificare lo storico. Il podio usa il soprannome e l’avatar di ciascun profilo.

Il vincitore e il finalista ricevono oro e argento. Chi perde una semifinale giocata o assegnata a tavolino riceve il bronzo, a pari merito se sono in due. I passaggi gratuiti non assegnano il bronzo. Se i gironi qualificano direttamente due finalisti, il bronzo va al primo escluso di ogni girone. Con due soli partecipanti sono assegnati oro e argento.

## Server e dati

Conserva **club-inviti.json** accanto a **server.cjs** e la cartella **dati** a ogni aggiornamento. Il file privato del server contiene i campi `bootstrap` e `invite`, due stringhe distinte di 20 caratteri esadecimali maiuscoli. Includilo solo nello ZIP privato LAN, mai in Git o in `public`. All'avvio il server applica i codici anche a un database precedente. Se l'amministratore è già stato creato, il primo codice rimane consumato. Un database vuoto costituisce una nuova installazione.

Se manca il file privato, il server riutilizza i codici in SQLite. Solo una nuova installazione dai sorgenti senza configurazione privata genera codici propri.

Il lanciatore usa HTTP e sceglie una sola interfaccia. Usalo su loopback o all'interno di una VPN privata fidata. Il sito non configura la VPN. Per HTTPS interno si possono fornire certificato e chiave o un proxy HTTPS aziendale. In caso di proxy, conserva l'header Host, disabilita il buffering per i flussi SSE e imposta CLUB_ORIGIN all'origine esterna esatta, senza barra finale.

| Variabile | Uso |
|---|---|
| CLUB_HOST | Indirizzo locale IPv4 privato o della VPN. Con node server.cjs il valore predefinito è 127.0.0.1 |
| CLUB_PORT | Porta, di norma 8787 |
| CLUB_DATA | Cartella persistente, di norma dati accanto al server |
| CLUB_CERT e CLUB_KEY | Percorsi dei due file PEM per HTTPS |
| CLUB_ORIGIN | Origine completa se si usa un indirizzo differente tramite proxy |

La cartella **dati** contiene il database SQLite, i profili, i codici di invito, le sessioni e i tornei. Tienila privata. Per un backup arresta prima Node e copia tutta la cartella. Per aggiornare il programma conserva la stessa cartella dati. Un riavvio mantiene i risultati conclusi, ma interrompe le partite in memoria. Gli incontri ufficiali interrotti ripartono da zero con lo stesso link. Non sono inclusi recupero password via email, integrazione con account aziendali o pubblicazione esterna.

Per eseguire le verifiche dalla cartella del minisito usa un terminale con Node.js.

```powershell
node --test
```

Le prove creano archivi temporanei separati. Non usare dati o password aziendali reali nei test.
