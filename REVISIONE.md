# Revisione del minisito

## Party Mode su rete locale

- La home distingue lo schermo di gioco dal controller. Il primo QR abbina la TV tramite un admin. Il secondo permette ai giocatori di entrare in sala. In Chrome sono stati provati anche i codici manuali e cinque larghezze della home da 320 a 1366 pixel.
- La scadenza della sessione di uno spettatore conserva il conto alla rovescia e le conferme. Se manca un titolare il server annulla la partenza. In Re della collina gli ingressi tardivi e i rientri dalla curva rispettano la coda. La prova in browser ha seguito il terzo account fino all’avvio del secondo duello.
- In squadra il server calcola una volta sola la vittoria per lo storico e la classifica di sala. I test distinguono KO, ritiro e disconnessione oltre il tempo consentito.
- La suite Node è passata con 76 test. Le prove su server isolato hanno coperto le sette modalità TV. La rissa ha usato due controller in Chrome e dodici client simulati, con uno spettatore aggiuntivo per reazioni e voti. Sono stati verificati il rientro di un controller e la riapertura dello schermo durante il combattimento.

## Regia, scenari e costumi

- I duelli condividono la simulazione tra browser e server. I test confrontano i danni delle 15 super invertendo i lati. Il riquadro di MY8 rilegge soltanto fotogrammi del gioco. Non usa fotocamere o registrazioni esterne.
- Ogni stanza conserva le scelte e la regola iniziale. Il seed dello scenario è separato dagli eventi di combattimento. Le prove controllano l’ordine dei giocatori, le rivincite, gli spettatori e il riavvio del database.
- L’impostazione di MY8 è personale. Gli allenamenti sono dichiarati dal client e possono sbloccare solo il costume. I risultati ufficiali rimangono a carico del server.
- Le arene e i personaggi sono 14. La rissa ha da 2 a 14 posti e consente di combinare bot scelti e casuali senza duplicati. Una prova in Chrome con giocatore e spettatore ha verificato l’ordine delle super nella stessa stanza.

## Premiazioni e impostazioni

- L’attesa della rissa è un parametro riservato agli amministratori. I test coprono valore predefinito, autorizzazioni, limiti, salvataggio, riavvio e conservazione della scadenza di una stanza già in conto alla rovescia.
- Il server calcola il podio dai risultati già registrati, incluse le vittorie a tavolino e i tornei archiviati. I test coprono tabelloni incompleti, due soli giocatori, terzo posto condiviso, gironi e trasmissione del podio agli spettatori.
- Un solo componente gestisce la celebrazione del vincitore e la premiazione finale. Rispetta la preferenza di movimento ridotto del dispositivo. Chiudere o rivedere la scena non invia risultati al server.
- Le prove nel browser hanno incluso la rissa completa con spettatore, la conclusione anticipata di una sfida in rete, la finale con utenti sul tabellone, la riapertura del podio e il cambio del timer. Nelle prove dei duelli locali la fase finale è stata accelerata per controllare la schermata di vittoria in entrambe le modalità.

## Rissa in LAN

- Verificati la selezione mista, i conflitti di scelta, il cambio di host e i posti liberi. In Chrome sono entrati tre giocatori, tre bot e uno spettatore con due ondate da tre. I contatori sono stati verificati anche dopo un’uscita.
- Le prove del motore coprono tutte le dimensioni delle ondate e i danni delle 14 super davanti, dietro e nelle corsie vicine. La protezione da una super dura 25 aggiornamenti. I normali colpi ricevuti non rendono più immuni alla super.

## Prove precedenti della rissa a 13

- Il server usa un orologio monotono e avvia il conto alla prima selezione. Il valore predefinito è 15 secondi. La conferma è individuale. Solo una stanza rimasta vuota perde il timer. Allo scadere il server assegna i personaggi mancanti senza duplicati. I duelli e i tornei mantengono le proprie regole.
- Il server verifica lo scudo all'ingresso anche per le ondate tardive, riduce la frequenza e il danno degli attacchi dei bot e limita a due i bot che scelgono contemporaneamente lo stesso bersaglio. Un breve intervallo dopo un colpo pieno impedisce di accumulare altri danni immediati.
- Il browser interpola le posizioni fra 30 aggiornamenti al secondo, riutilizza le pose già disegnate e mantiene il giocatore in primo piano. Nomi e numeri di danno superflui sono stati rimossi durante il gioco.
- Su 50 partite simulate per modalità con una persona ferma e 12 bot, la sopravvivenza mediana dall'ingresso è passata da 4,1 a 21,6 secondi per l'ingresso simultaneo e da 7,9 a 29,2 secondi a coppie. I dati includono lo scudo ed escludono la lobby. Il sorteggio e i bot introducono variabilità.
- I test di regressione verificano prima scelta, timer invariato con nuovi arrivi, cambi e uscite, assegnazione automatica, azzeramento a lobby vuota, movimento protetto e resistenza ai colpi consecutivi.

## Modifiche verificate

| Area | Problema riscontrato | Intervento |
|---|---|---|
| Rissa | Un giocatore uscito poteva beneficiare del proseguimento sotto il controllo di un bot. | La gestione di uscita e disconnessione distingue la rinuncia dal rientro temporaneo. |
| Riconnessione | Al rientro del secondo giocatore la partita poteva rimanere in attesa. | Il server verifica le connessioni attive e riprende la simulazione quando i due posti sono di nuovo collegati. |
| Spettatori | Chi si collegava in ritardo doveva ricostruire il punto attuale della partita. | Il server invia la sequenza compressa dei comandi per i duelli o lo stato corrente della rissa, inclusa la pausa. |
| Avviso di turno | Il controllo periodico del prossimo incontro riceveva un errore 404 dopo la riorganizzazione delle API. | La richiesta GET è gestita tra le letture autenticate. Il test HTTP verifica la risposta prima e dopo la finale e per un estraneo alla partita. |

## Separazione del codice

- `server.cjs` serve i file e instrada le richieste. `accessi.cjs` gestisce credenziali e sessioni. `archivio.cjs` centralizza i dati SQLite.
- `tornei.cjs` gestisce sorteggi, qualificazioni, classifiche e avanzamento. I risultati ufficiali provengono dal server o da una decisione amministrativa a tavolino.
- `stanze.cjs` gestisce i giocatori e il ciclo degli incontri. `motore.cjs` riutilizza le regole del duello anche sul server. `rissa.cjs` gestisce l'arena collettiva.
- `dirette.cjs` distribuisce gli aggiornamenti agli spettatori senza assegnare comandi. `locali.cjs` isola le trasmissioni facoltative dei duelli su un PC. Queste trasmissioni non modificano le classifiche.

## Prove

Per ripetere i test automatici usa il comando in [LEGGIMI.md](LEGGIMI.md).

- Tornei da 2 a 64 iscritti, posti liberi, gironi, criteri di parità e avanzamento fino al vincitore.
- Simulazione delle partite, riconnessione, uscita, diritti dello spettatore e risse con le due modalità di ingresso.
- Prova HTTP con 30 account locali, 15 incontri simultanei e un flusso spettatore aggiuntivo aperto da uno degli account. Controlli su risorse riservate, accesso admin, assegnazione del match, salvataggio del risultato e riavvio del server.
- Prove separate in browser con profili di prova, schermo touch simulato, partite libere durante un torneo, visione di una finale già iniziata e trasmissione di duelli locali.

## Limiti della verifica

La prova di concorrenza è breve e usa la stessa macchina. Non misura il ritardo sulla VPN aziendale. Prima del torneo conviene fare un duello e aprire la relativa diretta da un altro dispositivo sulla rete effettiva. Restano da verificare i dispositivi mobili fisici, la configurazione della VPN e gli eventuali certificati aziendali.

L'applicazione è pensata per un solo processo su rete privata. Se si riavvia l'host, le partite in corso vanno rigiocate. Se un iscritto non entra mai nella stanza ufficiale, l'admin deve assegnare l'eventuale vittoria a tavolino.
