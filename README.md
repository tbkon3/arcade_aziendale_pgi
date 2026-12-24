# Vendicatori d’ufficio · Arcade

Picchiaduro per i tornei aziendali. Puoi sfidare il PC, giocare sulla stessa tastiera o in rete, entrare in una rissa con 2–14 lottatori e seguire gli incontri come spettatore. I tornei supportano sia l’eliminazione diretta sia i gironi con qualificazione.

**Party Mode** consente di giocare con i telefoni davanti a una o più TV in LAN. Apri `/tv` sullo schermo e `/party` sul telefono. Consulta il [manuale](LEGGIMI.md) per abbinamento, regia, tornei e controlli.

I 14 personaggi hanno arene personali. L’amministratore può impostare l’alternanza degli scenari per modalità e per torneo. Prova le super e i 14 costumi alternativi nella palestra delle mosse. Il profilo registra le sfide, le statistiche e i piazzamenti. Nei tornei puoi impostare le regole del combattimento e la durata degli incontri per fase.

## Avvio rapido

Serve Node.js 22.20 o successivo. Il gioco usa SQLite integrato in Node e si avvia senza installare dipendenze.

Su Windows apri **AVVIA.cmd** e scegli il PC locale oppure l’indirizzo della VPN. In alternativa esegui da terminale nella cartella del progetto

```sh
node server.cjs
```

Apri [il gioco in locale](http://127.0.0.1:8787). Al primo avvio, registrati con il codice **Primo amministratore** mostrato nel terminale. Condividi con i colleghi solo il codice **Invito colleghi** e il link della rete privata.

## Gestione del server

Le preferenze in **Profilo → Personalizza tasti** seguono l'account. Il pacchetto LAN include il file privato `club-inviti.json` accanto a `server.cjs`. Conservalo negli aggiornamenti insieme a `dati/` e tienilo fuori da Git. In una nuova installazione dai soli sorgenti il server genera codici indipendenti.

Mantieni attivo un solo processo Node durante gli incontri. Le partite in corso risiedono in memoria. Profili, tornei e risultati sono salvati in `dati/club.sqlite`. Conserva la cartella `dati` su disco persistente e fai un backup a server fermo prima di aggiornare.

Il server gestisce anche l’accesso ai file di gioco. Pubblicare direttamente la cartella `public` esporrebbe i contenuti senza verifica dell’invito. Per la configurazione della VPN, HTTPS, i comandi e la gestione dei tornei consulta [la guida completa](LEGGIMI.md).

## Test

```sh
node --test
```

Per confrontare le mosse esegui `node confronto.cjs 12 342`. Il primo numero fissa le prove per livello e il secondo il seme iniziale. Il comando simula 13.104 duelli con 14 personaggi, sempre a lati invertiti. La colonna «comune» applica le stesse strategie a tutti. Le altre tre usano i livelli della CPU. Ogni colonna riporta le vittorie percentuali, con mezzo punto per i pareggi. I risultati aiutano a individuare gli squilibri e dipendono dallo stile di gioco.
