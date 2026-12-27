import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

export const FlightActionFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant;
  // flappy | canyon | tunnel | gravity | dino | meteor | rain | catcher | hopper | swarm
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    let raf = 0;
    let done = false;
    let holding = false;
    let currentScore = 0;
    let frame = 0;
    const keys = new Set<string>();
    let pointerX = W / 2;

    const updateScore = (val: number) => {
      currentScore = val;
      setScore(val);
      onScore(val);
    };

    const onDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      keys.add(e.key.toLowerCase());
      holding = true;
      actionTrigger?.();
    };
    const onUp = (e: KeyboardEvent) => {
      keys.delete(e.key.toLowerCase());
      if (e.key === ' ' || e.key === 'ArrowUp') holding = false;
    };
    const onPointerDown = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width) * W;
      holding = true;
      actionTrigger?.();
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width) * W;
    };
    const onPointerUp = () => {
      holding = false;
    };

    let actionTrigger: (() => void) | null = null;

    window.addEventListener('keydown', onDown);
    window.addEventListener('keyup', onUp);
    canvas.addEventListener('pointerdown', onPointerDown);
    canvas.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);

    const endGame = (title: string, subtitle: string) => {
      if (done) return;
      done = true;
      sfx.lose();
      onFinish({ title, subtitle, score: currentScore, won: false });
    };

    if (variant === 'flappy' || variant === 'canyon') {
      let y = H / 2;
      let vy = 0;
      const gap = variant === 'canyon' ? 108 : 132;
      const speed = variant === 'canyon' ? 3.5 : 2.8;
      const gravity = variant === 'canyon' ? 0.42 : 0.36;
      const pipes: { x: number; top: number; scored: boolean }[] = [];
      onStatus('Tap or press Space to fly');

      actionTrigger = () => {
        vy = variant === 'canyon' ? -7.2 : -6.6;
        sfx.move();
      };

      const loop = () => {
        if (done) return;
        frame++;
        if (frame % (variant === 'canyon' ? 78 : 95) === 0) {
          const top = 46 + Math.random() * (H - gap - 92);
          pipes.push({ x: W + 20, top, scored: false });
        }
        vy += gravity;
        y += vy;
        if (y < 10 || y > H - 10) return endGame('Crashed', `Passed ${currentScore} gates.`);

        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);

        for (let i = pipes.length - 1; i >= 0; i--) {
          const p = pipes[i];
          p.x -= speed;
          ctx.fillStyle = '#252a3b';
          ctx.beginPath();
          ctx.roundRect(p.x, 0, 48, p.top, [0, 0, 8, 8]);
          ctx.roundRect(p.x, p.top + gap, 48, H - p.top - gap, [8, 8, 0, 0]);
          ctx.fill();

          if (!p.scored && p.x + 48 < 120) {
            p.scored = true;
            updateScore(currentScore + 1);
            sfx.score();
          }
          if (120 + 11 > p.x && 120 - 11 < p.x + 48) {
            if (y - 11 < p.top || y + 11 > p.top + gap) {
              return endGame('Crashed', `Passed ${currentScore} gates.`);
            }
          }
          if (p.x < -60) pipes.splice(i, 1);
        }

        ctx.fillStyle = game.accent;
        ctx.beginPath();
        ctx.arc(120, y, 11, 0, Math.PI * 2);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'tunnel') {
      let y = H / 2;
      let vy = 0;
      const trail: number[] = [];
      let top = 40;
      let tunnelH = 210;
      onStatus('Hold to rise · Release to dive');

      const loop = () => {
        if (done) return;
        frame++;
        vy += holding ? -0.45 : 0.45;
        vy = Math.max(-6, Math.min(6, vy));
        y += vy;
        top = Math.max(20, Math.min(H - tunnelH - 20, top + Math.sin(frame * 0.03) * 1.8 + Math.cos(frame * 0.07) * 0.9));
        if (frame % 120 === 0 && tunnelH > 130) tunnelH -= 6;
        if (frame % 10 === 0) updateScore(currentScore + 1);

        if (y - 8 < top || y + 8 > top + tunnelH) {
          return endGame('Wall Hit', `Distance: ${currentScore}`);
        }

        trail.push(y);
        if (trail.length > 35) trail.shift();

        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#1b1f2d';
        ctx.fillRect(0, 0, W, top);
        ctx.fillRect(0, top + tunnelH, W, H - top - tunnelH);
        ctx.strokeStyle = game.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        trail.forEach((ty, i) => {
          const tx = 140 - (trail.length - i) * 4;
          if (i === 0) ctx.moveTo(tx, ty);
          else ctx.lineTo(tx, ty);
        });
        ctx.stroke();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(140, y, 7, 0, Math.PI * 2);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'gravity') {
      let y = H - 56;
      let flipped = false;
      const obstacles: { x: number; top: boolean; w: number; h: number }[] = [];
      onStatus('Tap or Space to flip gravity');

      actionTrigger = () => {
        flipped = !flipped;
        sfx.move();
      };

      const loop = () => {
        if (done) return;
        frame++;
        const targetY = flipped ? 46 : H - 46;
        y += (targetY - y) * 0.22;

        if (frame % 58 === 0) {
          obstacles.push({ x: W + 10, top: Math.random() < 0.5, w: 26, h: 52 + Math.random() * 44 });
        }
        if (frame % 15 === 0) updateScore(currentScore + 1);

        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = '#1e2230';
        ctx.fillRect(0, 0, W, 32);
        ctx.fillRect(0, H - 32, W, 32);

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.x -= 5.2 + Math.min(3, currentScore * 0.02);
          const oy = o.top ? 32 : H - 32 - o.h;
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.roundRect(o.x, oy, o.w, o.h, 5);
          ctx.fill();

          if (110 + 12 > o.x && 110 - 12 < o.x + o.w && y + 12 > oy && y - 12 < oy + o.h) {
            return endGame('Impact', `Distance: ${currentScore}`);
          }
          if (o.x < -40) obstacles.splice(i, 1);
        }

        ctx.fillStyle = game.accent;
        ctx.beginPath();
        ctx.roundRect(98, y - 12, 24, 24, 6);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'dino') {
      const groundY = H - 56;
      let y = groundY;
      let vy = 0;
      const obstacles: { x: number; w: number; h: number }[] = [];
      onStatus('Tap or Space to jump');

      actionTrigger = () => {
        if (y >= groundY - 2) {
          vy = -12.5;
          sfx.pop();
        }
      };

      const loop = () => {
        if (done) return;
        frame++;
        vy += 0.65;
        y = Math.min(groundY, y + vy);
        const speed = 5 + Math.min(5, currentScore * 0.03);

        if (frame % Math.max(46, Math.floor(86 - currentScore * 0.15)) === 0) {
          obstacles.push({ x: W + 20, w: 18 + Math.random() * 18, h: 28 + Math.random() * 28 });
        }
        if (frame % 10 === 0) updateScore(currentScore + 1);

        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        ctx.fillRect(0, groundY, W, 2);

        for (let i = obstacles.length - 1; i >= 0; i--) {
          const o = obstacles[i];
          o.x -= speed;
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.roundRect(o.x, groundY - o.h, o.w, o.h, [4, 4, 0, 0]);
          ctx.fill();

          if (96 + 24 > o.x && 96 < o.x + o.w && y > groundY - o.h) {
            return endGame('Tripped', `Distance: ${currentScore}`);
          }
          if (o.x < -50) obstacles.splice(i, 1);
        }

        ctx.fillStyle = game.accent;
        ctx.beginPath();
        ctx.roundRect(96, y - 34, 24, 34, 6);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'meteor' || variant === 'rain' || variant === 'catcher') {
      let px = W / 2;
      const items: { x: number; y: number; r: number; speed: number; good: boolean }[] = [];
      onStatus(variant === 'catcher' ? 'Catch glowing orbs, dodge red' : 'Dodge falling hazards');

      const loop = () => {
        if (done) return;
        frame++;
        if (keys.has('arrowleft') || keys.has('a')) px -= 7.5;
        else if (keys.has('arrowright') || keys.has('d')) px += 7.5;
        else px = pointerX;
        px = Math.max(24, Math.min(W - 24, px));

        const spawnEvery = variant === 'rain' ? 12 : variant === 'catcher' ? 24 : 18;
        if (frame % spawnEvery === 0) {
          const isGood = variant === 'catcher' ? Math.random() < 0.72 : false;
          items.push({
            x: 18 + Math.random() * (W - 36),
            y: -16,
            r: variant === 'rain' ? 7 : 10 + Math.random() * 6,
            speed: (variant === 'rain' ? 4.8 : 3.4) + Math.random() * 2 + Math.min(2.5, currentScore * 0.02),
            good: isGood,
          });
        }
        if (variant !== 'catcher' && frame % 20 === 0) updateScore(currentScore + 1);

        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);

        for (let i = items.length - 1; i >= 0; i--) {
          const it = items[i];
          it.y += it.speed;
          ctx.fillStyle = it.good ? '#34d399' : '#f43f5e';
          ctx.beginPath();
          if (variant === 'rain') {
            ctx.roundRect(it.x - 2, it.y - 10, 4, 20, 2);
          } else {
            ctx.arc(it.x, it.y, it.r, 0, Math.PI * 2);
          }
          ctx.fill();

          const dx = it.x - px;
          const dy = it.y - (H - 36);
          if (Math.hypot(dx, dy) < it.r + 16) {
            if (it.good) {
              items.splice(i, 1);
              updateScore(currentScore + 1);
              sfx.score();
              continue;
            }
            return endGame('Struck', `Score: ${currentScore}`);
          }
          if (it.y > H + 24) items.splice(i, 1);
        }

        ctx.fillStyle = game.accent;
        ctx.beginPath();
        ctx.roundRect(px - 22, H - 42, 44, 14, 7);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else if (variant === 'hopper') {
      const lanes = 7;
      const lh = H / lanes;
      let px = W / 2;
      let py = H - lh / 2;
      const cars: { x: number; lane: number; w: number; speed: number }[] = [];
      for (let l = 1; l < lanes - 1; l++) {
        const dir = l % 2 === 0 ? 1 : -1;
        const speed = dir * (2 + Math.random() * 2.2);
        cars.push({ x: Math.random() * W, lane: l, w: 66, speed });
        cars.push({ x: (Math.random() * W + 280) % W, lane: l, w: 66, speed });
      }
      onStatus('Use Arrow keys to cross');

      const move = (dx: number, dy: number) => {
        px = Math.max(20, Math.min(W - 20, px + dx * 48));
        py = Math.max(lh / 2, Math.min(H - lh / 2, py + dy * lh));
        sfx.move();
        if (py <= lh) {
          updateScore(currentScore + 1);
          sfx.score();
          py = H - lh / 2;
          px = W / 2;
        }
      };

      const onHopKey = (e: KeyboardEvent) => {
        if (e.key === 'ArrowUp' || e.key.toLowerCase() === 'w') move(0, -1);
        if (e.key === 'ArrowDown' || e.key.toLowerCase() === 's') move(0, 1);
        if (e.key === 'ArrowLeft' || e.key.toLowerCase() === 'a') move(-1, 0);
        if (e.key === 'ArrowRight' || e.key.toLowerCase() === 'd') move(1, 0);
      };
      window.addEventListener('keydown', onHopKey);
      actionTrigger = () => move(0, -1);

      const loop = () => {
        if (done) return;
        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);
        for (let l = 0; l < lanes; l++) {
          ctx.fillStyle = l === 0 || l === lanes - 1 ? '#142620' : l % 2 === 0 ? '#12151e' : '#0f121a';
          ctx.fillRect(0, l * lh, W, lh - 1);
        }

        for (const c of cars) {
          c.x += c.speed * (1 + Math.min(0.8, currentScore * 0.08));
          if (c.speed > 0 && c.x > W + 80) c.x = -c.w - 20;
          if (c.speed < 0 && c.x < -c.w - 40) c.x = W + 20;
          const cy = c.lane * lh + 10;
          const ch = lh - 20;
          ctx.fillStyle = c.speed > 0 ? '#818cf8' : '#f43f5e';
          ctx.beginPath();
          ctx.roundRect(c.x, cy, c.w, ch, 6);
          ctx.fill();

          if (px + 11 > c.x && px - 11 < c.x + c.w && Math.abs(py - (cy + ch / 2)) < ch / 2 + 8) {
            window.removeEventListener('keydown', onHopKey);
            return endGame('Traffic Hit', `Crossings completed: ${currentScore}`);
          }
        }

        ctx.fillStyle = '#34d399';
        ctx.beginPath();
        ctx.arc(px, py, 13, 0, Math.PI * 2);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);

      return () => {
        done = true;
        cancelAnimationFrame(raf);
        window.removeEventListener('keydown', onHopKey);
        window.removeEventListener('keydown', onDown);
        window.removeEventListener('keyup', onUp);
        canvas.removeEventListener('pointerdown', onPointerDown);
        canvas.removeEventListener('pointermove', onPointerMove);
        window.removeEventListener('pointerup', onPointerUp);
      };
    } else {
      // space swarm shooter
      let px = W / 2;
      const bullets: { x: number; y: number }[] = [];
      const enemies: { x: number; y: number; alive: boolean }[] = [];
      const spawnWave = () => {
        enemies.length = 0;
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 8; c++) {
            enemies.push({ x: 80 + c * 62, y: 46 + r * 36, alive: true });
          }
        }
      };
      spawnWave();
      let dir = 1;
      onStatus('Move to aim · Auto-fire active');

      const loop = () => {
        if (done) return;
        frame++;
        if (keys.has('arrowleft') || keys.has('a')) px -= 7;
        else if (keys.has('arrowright') || keys.has('d')) px += 7;
        else px = pointerX;
        px = Math.max(24, Math.min(W - 24, px));

        if (frame % 14 === 0) {
          bullets.push({ x: px, y: H - 46 });
        }

        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);

        for (let i = bullets.length - 1; i >= 0; i--) {
          bullets[i].y -= 7;
          ctx.fillStyle = '#e0e7ff';
          ctx.fillRect(bullets[i].x - 2, bullets[i].y - 6, 4, 12);
          if (bullets[i].y < 0) bullets.splice(i, 1);
        }

        let edge = false;
        let aliveCount = 0;
        for (const en of enemies) {
          if (!en.alive) continue;
          aliveCount++;
          en.x += dir * (1.2 + Math.min(2, currentScore * 0.02));
          if (en.x < 28 || en.x > W - 28) edge = true;
          ctx.fillStyle = '#f43f5e';
          ctx.beginPath();
          ctx.roundRect(en.x - 16, en.y - 10, 32, 20, 5);
          ctx.fill();

          if (en.y > H - 56) {
            return endGame('Swarm Breached', `Targets cleared: ${currentScore}`);
          }

          for (let j = bullets.length - 1; j >= 0; j--) {
            if (Math.abs(bullets[j].x - en.x) < 18 && Math.abs(bullets[j].y - en.y) < 14) {
              en.alive = false;
              bullets.splice(j, 1);
              updateScore(currentScore + 10);
              sfx.pop();
              break;
            }
          }
        }
        if (edge) {
          dir *= -1;
          enemies.forEach((en) => { en.y += 16; });
        }
        if (aliveCount === 0) {
          sfx.score();
          spawnWave();
        }

        ctx.fillStyle = game.accent;
        ctx.beginPath();
        ctx.moveTo(px, H - 48);
        ctx.lineTo(px - 16, H - 22);
        ctx.lineTo(px + 16, H - 22);
        ctx.closePath();
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      done = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onDown);
      window.removeEventListener('keyup', onUp);
      canvas.removeEventListener('pointerdown', onPointerDown);
      canvas.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };
  }, [game.accent, onFinish, onScore, onStatus, restartSignal, variant]);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="font-mono-num text-sm text-zinc-200">Score: {score}</div>
      <canvas
        ref={canvasRef}
        width={620}
        height={360}
        className="w-full max-w-[580px] aspect-[620/360] rounded-xl border border-white/[0.08] bg-[#0d0f15] touch-game cursor-pointer"
      />
    </div>
  );
};
