'use strict';
// Un solo invio alla volta per preservare l'ordine dei tasti su connessioni lente.
class Trasmissione {
  constructor(button) {
    this.button = button;
    this.enabled = false;
    this.buffer = [];
    this.pending = false;
    button.hidden = false;
    button.onclick = () => {
      this.enabled = !this.enabled;
      if (!this.enabled) this.stop();
      else toast('Diretta attiva per i colleghi dal primo round.');
      this.label();
    };
    window.addEventListener('pagehide', () => this.stop());
  }
  label(n = 0) {
    this.button.textContent = this.enabled ? '● In diretta (' + n + ')' : 'Trasmetti';
  }
  stop() {
    const id = this.id;
    this.id = null;
    this.version = (this.version || 0) + 1;
    if (id)
      navigator.sendBeacon(
        '/api/local',
        new Blob([JSON.stringify({ action: 'stop', id })], { type: 'application/json' }),
      );
  }
  after(scene) {
    if (scene !== this.game) {
      if (this.game) this.stop();
      this.game = scene;
      this.buffer = [];
      this.read = 0;
      this.last = 0;
      this.done = false;
    }
    if (!scene) return;
    if (scene.time !== this.last) {
      this.buffer.push((scene.recorded?.[0] || 0) | ((scene.recorded?.[1] || 0) << 9));
      this.last = scene.time;
    }
    if (this.enabled && !this.pending && !this.done) this.send(scene);
  }
  async send(g) {
    const version = this.version;
    this.pending = true;
    try {
      if (!this.id) {
        const value = await api('local', {
          action: 'open',
          mode: g.mode,
          seed: g.initialSeed,
          stages: g.stages,
          stageRule: g.stageRule,
          guard: g.autoBlock,
          a: App.p1,
          b: App.p2,
        });
        if (this.version !== version) {
          await api('local', { action: 'stop', id: value.id });
          return;
        }
        this.id = value.id;
        this.read = 0;
      }
      const done = g.phase === 'over',
        now = Date.now();
      if (
        !done &&
        this.buffer.length - this.read < 3 &&
        now - this.sent < 500 &&
        this.paused === g.paused
      )
        return;
      do {
        const batch = this.buffer.slice(this.read, this.read + 100);
        const final = done && this.read + batch.length === this.buffer.length;
        this.sent = now;
        this.paused = g.paused;
        const result = await api('local', {
          action: 'frames',
          id: this.id,
          batch,
          pause: g.paused,
          score: [g.f1.wins, g.f2.wins],
          done: final,
        });
        if (version !== this.version) return;
        this.read += batch.length;
        this.label(result.viewers);
        if (result.closed || final) {
          this.done = true;
          this.id = null;
          this.enabled = false;
          this.label();
          break;
        }
      } while (this.buffer.length - this.read >= 100 || done);
    } catch {
      if (this.version === version) {
        this.enabled = false;
        this.stop();
        this.label();
        toast('Trasmissione interrotta. Puoi riattivarla.');
      }
    } finally {
      this.pending = false;
    }
  }
}
