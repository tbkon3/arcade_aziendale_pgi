'use strict';
// Stesse regole per la previsione della lobby e per l'arbitro.
const FormatoRissa = (() => {
  function plan(format, connected) {
    const { lan, bots, empty, groupSize } = format;
    const free = lan - connected;
    const cpu = bots + (empty === 'fill' ? free : 0);
    const needed = empty === 'wait' ? free : Math.max(0, 2 - connected - cpu);
    const total = connected + cpu;
    return { free, cpu, needed, total, first: Math.min(groupSize || total, total) };
  }
  function entry(size, total) {
    return !size || size >= total ? 'Tutti insieme' : 'Ondate da ' + size;
  }
  // Raggi in coordinate di gioco. L'asse verticale è accorciato dalla prospettiva.
  const superMove = { radius: 300, depth: 1.8, core: 150, close: 160, edge: 100 };
  const waveFrames = 45;
  const waveLabel = (waveFrames / 60).toFixed(2).replace('.', ',') + ' s';
  return { plan, entry, superMove, waveFrames, waveLabel };
})();
if (typeof module !== 'undefined') module.exports = FormatoRissa;
