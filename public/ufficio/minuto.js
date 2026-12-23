'use strict';
// La palestra e il duello condividono la stessa sequenza, inclusi i nove impatti.
function minutino({ F, D, sc, ghost, hit, sfx, fob, fx, target }) {
  return {
    update(t) {
      if (t === 1) {
        fob({
          layer: 'under',
          life: 108,
          draw(c, o) {
            Palco.minuto(c, clamp(D.x, 300, W - 300), GROUND - 365, o.t, target);
          },
        });
        sfx('bell');
      }
      F.noGrav = true;
      F.vx = 0;
      // Si cambia lato a ogni notifica. All'angolo si torna verso il centro.
      const step = Math.min(9, Math.ceil(t / 9)),
        last = step === 9,
        phase = ((t - 1) % 9) / 8;
      if (t <= 81) {
        if (phase === 0) {
          this.from = F.x;
          const offset = (step % 2 ? -1 : 1) * 105 * sc();
          const to = D.x + offset;
          this.to = to < 85 || to > W - 85 ? D.x - offset : to;
          ghost();
        }
        const k = 1 - (1 - phase) ** 3;
        F.x = this.from + (this.to - this.from) * k;
        F.y = GROUND - Math.sin(Math.PI * phase) * (last ? 93 : step % 2 ? 34 : 52);
        F.face = Math.sign(D.x - F.x) || 1;
        if (phase === 1) {
          fx.spark(F.x, F.y - 100, '#ffd23a', 8, 8);
          sfx(last ? 'heavy' : 'tick');
          hit(
            last ? 80 : 22,
            last
              ? { heavy: true, word: 'FINE CALL!', wcol: '#ffd23a', launch: 14, kb: 10 }
              : { word: false },
          );
          if (last) fx.confetti(D.x, GROUND - 260, 24, ['#ff7917', '#ffffff', '#ffd23a']);
        }
      }
      if (t > 95) {
        F.y = GROUND;
        F.noGrav = false;
        return true;
      }
    },
    poseFn(t, P) {
      const k = Math.min(1, ((t - 1) % 9) / 6);
      if (t > 72) {
        applyPose(P, ANIMS.kick.a);
        const spin = clamp((t - 73) / 7, 0, 1);
        P.sx = 1 - 0.45 * Math.sin(spin * Math.PI);
        P.fl = [-1.08 + 2.7 * spin, -0.94 * (1 - spin)];
        P.bl = [0.8 * (1 - spin), -0.67 * (1 - spin) - 0.2];
        P.tilt = 0.25 * Math.sin(spin * TAU);
        P.lean = -0.27;
      } else {
        const a = ANIMS[Math.floor((t - 1) / 9) % 2 ? 'kick' : 'punch'];
        applyPose(P, k < 0.55 ? a.w : a.a);
      }
      return true;
    },
  };
}
