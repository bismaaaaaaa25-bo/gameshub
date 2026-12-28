import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

export const PhysicsArcadeFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // hockey | lander | colorswitch | bounce | dropfall | bubbles | cannon | balloons | slice | pinball
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState('0');
  const [cannonAngle, setCannonAngle] = useState(45);
  const [cannonPower, setCannonPower] = useState(65);
  const angleRef = useRef(45);
  const powerRef = useRef(65);
  const fireRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    angleRef.current = cannonAngle;
  }, [cannonAngle]);

  useEffect(() => {
    powerRef.current = cannonPower;
  }, [cannonPower]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let raf = 0;
    let done = false;
    let frame = 0;
    let score = 0;
    let pointerX = W / 2;
    let pointerY = H / 2;
    let pointerDown = false;
    const keys = new Set<string>();

    const updateScore = (val: number) => {
      score = val;
      setHud(`${val}`);
      onScore(val);
    };

    const onMove = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / r.width) * W;
      pointerY = ((e.clientY - r.top) / r.height) * H;
      if (pointerDown && variant === 'slice') sliceCheck?.(pointerX, pointerY);
    };
    const onDown = (e: PointerEvent) => {
      const r = canvas.getBoundingClientRect();
      pointerX = ((e.clientX - r.left) / r.width) * W;
      pointerY = ((e.clientY - r.top) / r.height) * H;
      pointerDown = true;
      clickTrigger?.(pointerX, pointerY);
    };
    const onUp = () => { pointerDown = false; };
    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
      keys.add(e.key.toLowerCase());
      keyTrigger?.(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    let clickTrigger: ((x: number, y: number) => void) | null = null;
    let sliceCheck: ((x: number, y: number) => void) | null = null;
    let keyTrigger: ((k: string) => void) | null = null;

    canvas.addEventListener('pointermove', onMove);
    canvas.addEventListener('pointerdown', onDown);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    const end = (title: string, subtitle: string, won = false) => {
      if (done) return;
      done = true;
      if (won) sfx.win();
      else sfx.lose();
      onFinish({ title, subtitle, score, won });
    };

    if (variant === 'hockey') {
      let px = W / 2, py = H - 70;
      let ax = W / 2, ay = 70;
      let bx = W / 2, by = H / 2, bvx = 4.2, bvy = 3.2;
      let s1 = 0, s2 = 0;
      const goalW = 140;
      onStatus('Drag striker to score in the top goal · First to 5');
      setHud('0 : 0');

      const reset = (dir: number) => {
        bx = W / 2; by = H / 2;
        bvx = (Math.random() - 0.5) * 4;
        bvy = dir * 3.8;
      };

      const loop = () => {
        if (done) return;
        const nxp = Math.max(24, Math.min(W - 24, pointerX));
        const nyp = Math.max(H / 2 + 24, Math.min(H - 24, pointerY));
        const pvx = nxp - px, pvy = nyp - py;
        px = nxp; py = nyp;

        ax += (Math.max(40, Math.min(W - 40, bx)) - ax) * 0.08;
        ay += ((by < H / 2 ? Math.max(36, by - 20) : 64) - ay) * 0.06;

        bx += bvx; by += bvy;
        bvx *= 0.996; bvy *= 0.996;
        if (bx < 16 || bx > W - 16) { bvx *= -1; bx = Math.max(16, Math.min(W - 16, bx)); sfx.move(); }
        if (by < 16) {
          if (Math.abs(bx - W / 2) < goalW / 2) {
            s1++; onScore(s1); setHud(`${s1} : ${s2}`); sfx.score();
            if (s1 >= 5) return end('You Win', `Final ${s1} – ${s2}`, true);
            reset(1);
          } else { bvy = Math.abs(bvy); sfx.move(); }
        }
        if (by > H - 16) {
          if (Math.abs(bx - W / 2) < goalW / 2) {
            s2++; setHud(`${s1} : ${s2}`); sfx.error();
            if (s2 >= 5) return end('AI Wins', `Final ${s1} – ${s2}`, false);
            reset(-1);
          } else { bvy = -Math.abs(bvy); sfx.move(); }
        }

        const hit = (sx: number, sy: number, svx: number, svy: number) => {
          const dx = bx - sx, dy = by - sy, d = Math.hypot(dx, dy);
          if (d < 36 && d > 0.1) {
            const nx = dx / d, ny = dy / d;
            bx = sx + nx * 37; by = sy + ny * 37;
            const speed = Math.min(11, Math.hypot(bvx, bvy) * 0.8 + Math.hypot(svx, svy) * 0.55 + 3.2);
            bvx = nx * speed; bvy = ny * speed;
            sfx.pop();
          }
        };
        hit(px, py, pvx, pvy);
        hit(ax, ay, 0, 0);

        ctx.fillStyle = '#0a1622';
        ctx.fillRect(0, 0, W, H);
        ctx.strokeStyle = 'rgba(255,255,255,0.14)';
        ctx.lineWidth = 2;
        ctx.beginPath(); ctx.moveTo(0, H / 2); ctx.lineTo(W, H / 2); ctx.stroke();
        ctx.beginPath(); ctx.arc(W / 2, H / 2, 48, 0, Math.PI * 2); ctx.stroke();
        ctx.fillStyle = 'rgba(52,211,153,0.35)';
        ctx.fillRect(W / 2 - goalW / 2, 0, goalW, 8);
        ctx.fillStyle = 'rgba(244,63,94,0.35)';
        ctx.fillRect(W / 2 - goalW / 2, H - 8, goalW, 8);

        ctx.fillStyle = '#f43f5e';
        ctx.beginPath(); ctx.arc(ax, ay, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#818cf8';
        ctx.beginPath(); ctx.arc(px, py, 22, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(bx, by, 13, 0, Math.PI * 2); ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'lander') {
      let x = W / 2, y = 44, vx = 0.6, vy = 0, fuel = 100;
      const padX = 180 + Math.random() * (W - 360), padW = 86;
      onStatus('Arrows/WASD to thrust · Land gently on the pad');
      setHud('Fuel 100%');

      const loop = () => {
        if (done) return;
        vy += 0.042;
        if (fuel > 0) {
          if (keys.has('arrowup') || keys.has('w') || pointerDown) { vy -= 0.12; fuel = Math.max(0, fuel - 0.35); }
          if (keys.has('arrowleft') || keys.has('a')) { vx -= 0.06; fuel = Math.max(0, fuel - 0.18); }
          if (keys.has('arrowright') || keys.has('d')) { vx += 0.06; fuel = Math.max(0, fuel - 0.18); }
        }
        x += vx; y += vy;
        setHud(`Fuel ${Math.round(fuel)}% · Vy ${vy.toFixed(1)}`);

        if (y >= H - 30) {
          const onPad = Math.abs(x - padX) < padW / 2 - 6;
          if (onPad && vy < 2.2 && Math.abs(vx) < 1.6) {
            updateScore(Math.round(fuel * 10));
            return end('Safe Touchdown', `Remaining fuel: ${Math.round(fuel)}%`, true);
          }
          return end('Hard Crash', onPad ? 'Too fast on descent.' : 'Missed the landing zone.', false);
        }
        if (x < 10 || x > W - 10) return end('Out of Bounds', 'Drifted off sector.', false);

        ctx.fillStyle = '#090b12';
        ctx.fillRect(0, 0, W, H);
        // Stars
        ctx.fillStyle = 'rgba(255,255,255,0.4)';
        for (let i = 0; i < 24; i++) ctx.fillRect((i * 89) % W, (i * 53) % (H - 60), 2, 2);
        // Surface
        ctx.fillStyle = '#1e2433';
        ctx.fillRect(0, H - 20, W, 20);
        // Pad
        ctx.fillStyle = '#34d399';
        ctx.fillRect(padX - padW / 2, H - 22, padW, 6);
        // Craft
        ctx.fillStyle = '#e2e8f0';
        ctx.beginPath();
        ctx.moveTo(x, y - 14); ctx.lineTo(x - 11, y + 10); ctx.lineTo(x + 11, y + 10); ctx.closePath(); ctx.fill();
        if (fuel > 0 && (keys.has('arrowup') || keys.has('w') || pointerDown)) {
          ctx.fillStyle = '#fbbf24';
          ctx.beginPath(); ctx.moveTo(x - 5, y + 10); ctx.lineTo(x + 5, y + 10); ctx.lineTo(x, y + 22); ctx.fill();
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'colorswitch') {
      const cols = ['#f43f5e', '#38bdf8', '#fbbf24', '#34d399'];
      let y = H - 70, vy = 0, ringY = 175, rot = 0;
      let ballColor = 0, ringScored = false;
      onStatus('Tap or Space to bounce through the matching color');

      const jump = () => { vy = -6.2; sfx.move(); };
      clickTrigger = jump;
      keyTrigger = (k) => { if (k === ' ' || k === 'arrowup') jump(); };

      const loop = () => {
        if (done) return;
        rot += 0.032 + Math.min(0.03, score * 0.002);
        vy += 0.28; y += vy;
        if (y > H - 28) { y = H - 28; vy = 0; }
        if (y < ringY - 82 && !ringScored) {
          ringScored = true;
          updateScore(score + 1);
          sfx.score();
          ballColor = (ballColor + 1) % 4;
          y = H - 55; vy = -2;
          ringScored = false;
        }

        const r = 64, dist = Math.abs(y - ringY);
        if (dist > r - 10 && dist < r + 10) {
          const hitTop = y < ringY;
          const angle = hitTop ? -Math.PI / 2 : Math.PI / 2;
          const local = ((angle - rot) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
          const seg = Math.floor(local / (Math.PI / 2)) % 4;
          if (seg !== ballColor) return end('Color Mismatch', `Passed ${score} rings.`, false);
        }

        ctx.fillStyle = '#090a10';
        ctx.fillRect(0, 0, W, H);
        ctx.save(); ctx.translate(W / 2, ringY); ctx.rotate(rot);
        for (let i = 0; i < 4; i++) {
          ctx.beginPath();
          ctx.arc(0, 0, r, i * Math.PI / 2, (i + 1) * Math.PI / 2);
          ctx.strokeStyle = cols[i]; ctx.lineWidth = 14; ctx.stroke();
        }
        ctx.restore();
        ctx.fillStyle = cols[ballColor];
        ctx.beginPath(); ctx.arc(W / 2, y, 10, 0, Math.PI * 2); ctx.fill();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'bounce') {
      let px = W / 2, py = H - 80, vy = -9;
      const plats: { x: number; y: number; w: number; move?: number }[] = [];
      for (let i = 0; i < 7; i++) {
        plats.push({ x: 40 + Math.random() * (W - 140), y: H - 30 - i * 58, w: 80, move: i > 2 ? (i % 2 === 0 ? 1.2 : -1.2) : 0 });
      }
      onStatus('Move pointer or A/D to bounce higher');

      const loop = () => {
        if (done) return;
        if (keys.has('arrowleft') || keys.has('a')) px -= 6.5;
        else if (keys.has('arrowright') || keys.has('d')) px += 6.5;
        else px += (pointerX - px) * 0.18;
        if (px < 0) px = W; if (px > W) px = 0;

        vy += 0.34; py += vy;
        if (vy > 0) {
          for (const p of plats) {
            if (py + 12 >= p.y && py + 12 <= p.y + 14 && px > p.x - 10 && px < p.x + p.w + 10) {
              vy = -10.5; sfx.pop(); break;
            }
          }
        }
        if (py < H / 2) {
          const shift = H / 2 - py;
          py = H / 2;
          updateScore(score + Math.round(shift * 0.25));
          for (const p of plats) {
            p.y += shift;
            if (p.y > H + 12) {
              p.y = -8; p.x = 24 + Math.random() * (W - 120);
            }
          }
        }
        if (py > H + 20) return end('Fell Down', `Climb score: ${score}`, false);

        ctx.fillStyle = '#090b12';
        ctx.fillRect(0, 0, W, H);
        plats.forEach((p) => {
          if (p.move) { p.x += p.move; if (p.x < 10 || p.x + p.w > W - 10) p.move *= -1; }
          ctx.fillStyle = p.move ? '#818cf8' : '#34d399';
          ctx.beginPath(); ctx.roundRect(p.x, p.y, p.w, 10, 5); ctx.fill();
        });
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'dropfall') {
      let px = W / 2, py = 70;
      const floors: { y: number; gapX: number; gapW: number }[] = [];
      for (let i = 0; i < 6; i++) floors.push({ y: 120 + i * 68, gapX: 60 + Math.random() * (W - 180), gapW: 84 });
      onStatus('Steer through gaps · Do not touch the ceiling');

      const loop = () => {
        if (done) return;
        frame++;
        if (keys.has('arrowleft') || keys.has('a')) px -= 6.5;
        else if (keys.has('arrowright') || keys.has('d')) px += 6.5;
        else px += (pointerX - px) * 0.16;
        px = Math.max(12, Math.min(W - 12, px));

        const speed = 1.9 + Math.min(2.2, score * 0.03);
        let onFloor = false;
        floors.forEach((f) => {
          f.y -= speed;
          if (py + 12 >= f.y && py + 12 <= f.y + 12 && (px < f.gapX || px > f.gapX + f.gapW)) {
            py = f.y - 12; onFloor = true;
          }
          if (f.y < -16) {
            f.y = H + 20; f.gapX = 40 + Math.random() * (W - 140);
            updateScore(score + 1); sfx.score();
          }
        });
        if (!onFloor) py = Math.min(H - 18, py + 4.8);
        if (py < 12) return end('Crushed at Top', `Floors dropped: ${score}`, false);

        ctx.fillStyle = '#0a0c14';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(244,63,94,0.35)';
        ctx.fillRect(0, 0, W, 10);
        floors.forEach((f) => {
          ctx.fillStyle = '#2b3248';
          ctx.fillRect(0, f.y, f.gapX, 12);
          ctx.fillRect(f.gapX + f.gapW, f.y, W - (f.gapX + f.gapW), 12);
        });
        ctx.fillStyle = game.accent;
        ctx.beginPath(); ctx.arc(px, py, 11, 0, Math.PI * 2); ctx.fill();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'bubbles') {
      const cols = ['#f43f5e', '#38bdf8', '#34d399', '#fbbf24'];
      const bubbles: { x: number; y: number; c: number; r: number }[] = [];
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 11; c++) {
          bubbles.push({ x: 52 + c * 42 + (r % 2) * 16, y: 38 + r * 36, c: Math.floor(Math.random() * 4), r: 17 });
        }
      }
      let nextC = Math.floor(Math.random() * 4);
      let shot: { x: number; y: number; vx: number; vy: number; c: number } | null = null;
      onStatus('Aim with pointer & click to pop matching groups');

      clickTrigger = (tx, ty) => {
        if (shot) return;
        const ang = Math.atan2(ty - (H - 28), tx - W / 2);
        if (ang > -0.15) return;
        shot = { x: W / 2, y: H - 28, vx: Math.cos(ang) * 9, vy: Math.sin(ang) * 9, c: nextC };
        nextC = Math.floor(Math.random() * 4);
        sfx.move();
      };

      const loop = () => {
        if (done) return;
        if (shot) {
          shot.x += shot.vx; shot.y += shot.vy;
          if (shot.x < 18 || shot.x > W - 18) shot.vx *= -1;
          const hitIdx = bubbles.findIndex((b) => Math.hypot(b.x - shot!.x, b.y - shot!.y) < 30);
          if (hitIdx >= 0 || shot.y < 22) {
            const stuck = { x: shot.x, y: Math.max(24, shot.y), c: shot.c, r: 17 };
            const matches = bubbles.filter((b) => b.c === stuck.c && Math.hypot(b.x - stuck.x, b.y - stuck.y) < 62);
            if (matches.length >= 2) {
              const set = new Set(matches);
              for (let i = bubbles.length - 1; i >= 0; i--) if (set.has(bubbles[i])) bubbles.splice(i, 1);
              updateScore(score + matches.length * 10 + 10); sfx.score();
            } else {
              bubbles.push(stuck); sfx.pop();
            }
            shot = null;
            if (bubbles.length === 0) return end('Sky Cleared', `Final score: ${score}`, true);
          }
        }
        ctx.fillStyle = '#090b12';
        ctx.fillRect(0, 0, W, H);
        bubbles.forEach((b) => {
          ctx.fillStyle = cols[b.c];
          ctx.beginPath(); ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2); ctx.fill();
        });
        if (shot) {
          ctx.fillStyle = cols[shot.c];
          ctx.beginPath(); ctx.arc(shot.x, shot.y, 16, 0, Math.PI * 2); ctx.fill();
        }
        // Aim guide
        const ang = Math.min(-0.18, Math.atan2(pointerY - (H - 28), pointerX - W / 2));
        ctx.setLineDash([4, 6]); ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath(); ctx.moveTo(W / 2, H - 28); ctx.lineTo(W / 2 + Math.cos(ang) * 90, H - 28 + Math.sin(ang) * 90); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = cols[nextC];
        ctx.beginPath(); ctx.arc(W / 2, H - 28, 16, 0, Math.PI * 2); ctx.fill();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'balloons') {
      const list: { x: number; y: number; r: number; speed: number; c: string }[] = [];
      const colors = ['#f43f5e', '#818cf8', '#34d399', '#fbbf24', '#38bdf8'];
      let missed = 0;
      onStatus('Tap rising balloons before 5 escape');
      setHud('Score 0 · Missed 0/5');

      clickTrigger = (tx, ty) => {
        for (let i = list.length - 1; i >= 0; i--) {
          if (Math.hypot(list[i].x - tx, list[i].y - ty) <= list[i].r + 10) {
            list.splice(i, 1);
            updateScore(score + 1);
            setHud(`Score ${score} · Missed ${missed}/5`);
            sfx.pop();
            break;
          }
        }
      };

      const loop = () => {
        if (done) return;
        frame++;
        if (frame % Math.max(26, 52 - score) === 0) {
          list.push({ x: 36 + Math.random() * (W - 72), y: H + 24, r: 18 + Math.random() * 10, speed: 1.6 + Math.min(2.8, score * 0.06), c: colors[Math.floor(Math.random() * colors.length)] });
        }
        ctx.fillStyle = '#090b12';
        ctx.fillRect(0, 0, W, H);
        for (let i = list.length - 1; i >= 0; i--) {
          const b = list[i];
          b.y -= b.speed;
          b.x += Math.sin(frame * 0.04 + i) * 0.6;
          ctx.strokeStyle = 'rgba(255,255,255,0.22)';
          ctx.beginPath(); ctx.moveTo(b.x, b.y + b.r); ctx.lineTo(b.x, b.y + b.r + 18); ctx.stroke();
          ctx.fillStyle = b.c;
          ctx.beginPath(); ctx.ellipse(b.x, b.y, b.r * 0.88, b.r, 0, 0, Math.PI * 2); ctx.fill();
          if (b.y < -28) {
            list.splice(i, 1); missed++;
            setHud(`Score ${score} · Missed ${missed}/5`);
            if (missed >= 5) return end('Too Many Escaped', `Popped ${score} balloons.`, false);
          }
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'slice') {
      const items: { x: number; y: number; vx: number; vy: number; r: number; bomb: boolean; c: string }[] = [];
      const cols = ['#34d399', '#38bdf8', '#fbbf24', '#a78bfa'];
      const trail: { x: number; y: number }[] = [];
      onStatus('Hold & swipe across glowing gems · Avoid red bombs');

      sliceCheck = (tx, ty) => {
        trail.push({ x: tx, y: ty });
        if (trail.length > 10) trail.shift();
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          if (Math.hypot(it.x - tx, it.y - ty) < it.r + 14) {
            if (it.bomb) return end('Bomb Sliced', `Score: ${score}`, false);
            items.splice(i, 1); updateScore(score + 1); sfx.score();
          }
        }
      };

      const loop = () => {
        if (done) return;
        frame++;
        if (frame % 44 === 0) {
          const bomb = Math.random() < 0.22;
          items.push({
            x: 80 + Math.random() * (W - 160),
            y: H + 20,
            vx: (Math.random() - 0.5) * 3.8,
            vy: -(9.5 + Math.random() * 2.5),
            r: bomb ? 18 : 20,
            bomb,
            c: bomb ? '#f43f5e' : cols[Math.floor(Math.random() * cols.length)],
          });
        }
        ctx.fillStyle = '#090b12';
        ctx.fillRect(0, 0, W, H);
        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.vy += 0.22; it.x += it.vx; it.y += it.vy;
          ctx.fillStyle = it.c;
          ctx.beginPath(); ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2); ctx.fill();
          if (it.bomb) {
            ctx.fillStyle = '#090b12'; ctx.font = 'bold 16px monospace'; ctx.textAlign = 'center';
            ctx.fillText('×', it.x, it.y + 6);
          }
          if (it.y > H + 40) items.splice(i, 1);
        }
        if (trail.length > 1) {
          ctx.strokeStyle = 'rgba(255,255,255,0.65)'; ctx.lineWidth = 3;
          ctx.beginPath(); trail.forEach((p, idx) => idx === 0 ? ctx.moveTo(p.x, p.y) : ctx.lineTo(p.x, p.y)); ctx.stroke();
        }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'cannon') {
      let shell: { x: number; y: number; vx: number; vy: number } | null = null;
      let targetX = 360 + Math.random() * 140;
      onStatus('Adjust angle & power, then fire at the emerald target');

      fireRef.current = () => {
        if (shell) return;
        const rad = (angleRef.current * Math.PI) / 180;
        const spd = powerRef.current * 0.145;
        shell = { x: 48, y: H - 40, vx: Math.cos(rad) * spd, vy: -Math.sin(rad) * spd };
        sfx.hit();
      };

      const loop = () => {
        if (done) return;
        if (shell) {
          shell.vy += 0.19; shell.x += shell.vx; shell.y += shell.vy;
          if (Math.hypot(shell.x - targetX, shell.y - (H - 36)) < 28) {
            updateScore(score + 10); sfx.score(); shell = null;
            targetX = 240 + Math.random() * (W - 280);
          } else if (shell.y > H || shell.x > W) {
            sfx.error(); shell = null;
          }
        }
        ctx.fillStyle = '#090c14';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#1b2333'; ctx.fillRect(0, H - 24, W, 24);
        ctx.fillStyle = '#34d399';
        ctx.beginPath(); ctx.arc(targetX, H - 36, 18, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e2e8f0';
        ctx.save(); ctx.translate(48, H - 36); ctx.rotate((-angleRef.current * Math.PI) / 180);
        ctx.fillRect(0, -6, 30, 12); ctx.restore();
        if (shell) { ctx.fillStyle = '#fbbf24'; ctx.beginPath(); ctx.arc(shell.x, shell.y, 7, 0, Math.PI * 2); ctx.fill(); }
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else {
      // pinball bumper table
      let bx = W / 2 + 20, by = 60, bvx = 2.4, bvy = 2;
      const bumpers = [
        { x: W / 2 - 70, y: 120, r: 24 },
        { x: W / 2 + 70, y: 120, r: 24 },
        { x: W / 2, y: 195, r: 22 },
      ];
      let flipActive = 0;
      onStatus('Tap or Space to flip ball upward off bumpers');
      const flip = () => { flipActive = 10; sfx.move(); };
      clickTrigger = flip;
      keyTrigger = (k) => { if (k === ' ' || k === 'arrowup') flip(); };

      const loop = () => {
        if (done) return;
        if (flipActive > 0) flipActive--;
        bvy += 0.2; bx += bvx; by += bvy;
        if (bx < 16 || bx > W - 16) { bvx *= -1; bx = Math.max(16, Math.min(W - 16, bx)); sfx.move(); }
        if (by < 16) { by = 16; bvy = Math.abs(bvy); }
        bumpers.forEach((bmp) => {
          const dx = bx - bmp.x, dy = by - bmp.y, d = Math.hypot(dx, dy);
          if (d < bmp.r + 11) {
            const nx = dx / d, ny = dy / d;
            bvx = nx * 6.5; bvy = ny * 6.5;
            updateScore(score + 15); sfx.score();
          }
        });
        if (by > H - 46 && by < H - 22 && Math.abs(bx - W / 2) < 92 && flipActive > 0) {
          bvy = -10.5; bvx = (bx - W / 2) * 0.08 + (Math.random() - 0.5) * 2; sfx.pop();
        }
        if (by > H + 16) return end('Ball Drained', `Final score: ${score}`, false);

        ctx.fillStyle = '#090b12'; ctx.fillRect(0, 0, W, H);
        bumpers.forEach((bmp) => {
          ctx.fillStyle = game.accent; ctx.beginPath(); ctx.arc(bmp.x, bmp.y, bmp.r, 0, Math.PI * 2); ctx.fill();
        });
        ctx.fillStyle = flipActive > 0 ? '#34d399' : '#e2e8f0';
        ctx.fillRect(W / 2 - 84, H - 38, 72, 10);
        ctx.fillRect(W / 2 + 12, H - 38, 72, 10);
        ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(bx, by, 10, 0, Math.PI * 2); ctx.fill();
        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      done = true; cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', onMove);
      canvas.removeEventListener('pointerdown', onDown);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [game.accent, onFinish, onScore, onStatus, restartSignal, variant]);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="font-mono-num text-sm text-zinc-200">{hud}</div>
      <canvas
        ref={canvasRef}
        width={540}
        height={350}
        className="w-full max-w-[540px] aspect-[540/350] rounded-xl border border-white/[0.1] bg-[#090b12] touch-game cursor-pointer"
      />
      {variant === 'cannon' && (
        <div className="flex w-full max-w-[540px] flex-wrap items-center gap-3 text-xs text-zinc-300">
          <label className="flex flex-1 items-center gap-2">
            Angle {cannonAngle}°
            <input type="range" min="15" max="80" value={cannonAngle} onChange={(e) => setCannonAngle(Number(e.target.value))} className="flex-1 accent-indigo-400" />
          </label>
          <label className="flex flex-1 items-center gap-2">
            Power {cannonPower}%
            <input type="range" min="30" max="100" value={cannonPower} onChange={(e) => setCannonPower(Number(e.target.value))} className="flex-1 accent-emerald-400" />
          </label>
          <button type="button" onClick={() => fireRef.current?.()} className="rounded-lg bg-indigo-500 px-5 py-2 text-xs font-medium text-white cursor-pointer">
            Fire
          </button>
        </div>
      )}
    </div>
  );
};
