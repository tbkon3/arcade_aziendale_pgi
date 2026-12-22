'use strict';
// L'estrazione è ripetibile per gli spettatori e non consuma il generatore del combattimento.
function scenarioPerTurno(regola, scelte, personaggi, seed, turno) {
  const count = scenarioPerTurno.count;
  const seat = regola === 'first' ? 0 : turno % personaggi.length;
  const scelta = scelte[seat] ?? -1;
  if (/^(0|[1-9]\d*)$/.test(regola) && Number(regola) < count) return Number(regola);
  const casuale = (n) => {
    let v = (seed ^ Math.imul(n + 1, 0x9e3779b1)) >>> 0;
    v = Math.imul(v ^ (v >>> 16), 0x45d9f3b);
    return (v ^ (v >>> 16)) >>> 0;
  };
  if (regola === 'random') {
    // Un passo coprimo con 14 visita tutti i fondali prima di ripetersi.
    const steps = [1, 3, 5, 9, 11, 13];
    return (casuale(0) + turno * steps[casuale(1) % steps.length]) % count;
  }
  if (regola === 'character' || scelta === -1) return personaggi[seat];
  return scelta === -2 ? casuale(seat) % count : scelta;
}
scenarioPerTurno.count = 14;
if (typeof module !== 'undefined') module.exports = scenarioPerTurno;
