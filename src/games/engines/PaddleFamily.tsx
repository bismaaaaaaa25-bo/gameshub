import React, { useEffect, useRef, useState } from 'react';
import { sfx } from '../../lib/audio';
import type { GameEngineProps } from '../../types/game';

interface Brick {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  color: string;
}

export const PaddleFamily: React.FC<GameEngineProps> = ({
  game,
  onScore,
  onFinish,
  onStatus,
  restartSignal,
}) => {
  const variant = game.config.variant; // pong_ai | pong_2p | squash | breakout | fortress | chaos_bricks
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [hud, setHud] = useState('0');
  const isBreakout = variant === 'breakout' || variant === 'fortress' || variant === 'chaos_bricks';
  const isSquash = variant === 'squash';
  const isPong2p = variant === 'pong_2p';

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const W = canvas.width;
    const H = canvas.height;
    let raf = 0;
    let done = false;
    const keys = new Set<string>();

    // Pointer tracking
    let pointerX = W / 2;
    let pointerY = H / 2;

    const handlePointer = (e: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      pointerX = ((e.clientX - rect.left) / rect.width) * W;
      pointerY = ((e.clientY - rect.top) / rect.height) * H;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
        e.preventDefault();
      }
      keys.add(e.key.toLowerCase());
    };
    const handleKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());

    canvas.addEventListener('pointermove', handlePointer);
    canvas.addEventListener('pointerdown', handlePointer);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);

    if (isBreakout) {
      const rows = variant === 'fortress' ? 6 : 5;
      const cols = variant === 'chaos_bricks' ? 10 : 8;
      const gap = 8;
      const marginX = 28;
      const bw = (W - marginX * 2 - gap * (cols - 1)) / cols;
      const bh = 22;
      const palette = ['#818cf8', '#60a5fa', '#34d399', '#fbbf24', '#fb7185', '#a78bfa'];
      const bricks: Brick[] = [];

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const maxHp =
            variant === 'fortress' && r < 2
              ? 2
              : variant === 'chaos_bricks' && (r + c) % 3 === 0
              ? 3
              : 1;
          bricks.push({
            x: marginX + c * (bw + gap),
            y: 48 + r * (bh + gap),
            w: bw,
            h: bh,
            hp: maxHp,
            maxHp,
            color: palette[r % palette.length],
          });
        }
      }

      let px = W / 2 - 52;
      const pw = variant === 'chaos_bricks' ? 88 : 108;
      let bx = W / 2;
      let by = H - 64;
      let bvx = (variant === 'chaos_bricks' ? 5.2 : 4.2) * (Math.random() < 0.5 ? -1 : 1);
      let bvy = variant === 'chaos_bricks' ? -5.2 : -4.4;
      let score = 0;
      let lives = 3;

      onStatus('Move mouse or Left/Right keys');
      setHud(`Score 0 · Lives ${lives}`);

      const loop = () => {
        if (done) return;
        if (keys.has('arrowleft') || keys.has('a')) px -= 8;
        else if (keys.has('arrowright') || keys.has('d')) px += 8;
        else px = pointerX - pw / 2;
        px = Math.max(8, Math.min(W - pw - 8, px));

        bx += bvx;
        by += bvy;

        if (bx < 8 || bx > W - 8) {
          bvx *= -1;
          bx = Math.max(8, Math.min(W - 8, bx));
          sfx.move();
        }
        if (by < 8) {
          bvy = Math.abs(bvy);
          sfx.move();
        }

        // Paddle hit
        if (by >= H - 30 && by <= H - 14 && bx >= px - 6 && bx <= px + pw + 6 && bvy > 0) {
          const norm = (bx - (px + pw / 2)) / (pw / 2);
          bvx = norm * (variant === 'chaos_bricks' ? 6.5 : 5.5);
          bvy = -Math.abs(bvy);
          sfx.pop();
        }

        // Brick collisions
        let remaining = 0;
        for (const brick of bricks) {
          if (brick.hp <= 0) continue;
          remaining++;
          if (bx + 7 > brick.x && bx - 7 < brick.x + brick.w && by + 7 > brick.y && by - 7 < brick.y + brick.h) {
            brick.hp -= 1;
            if (brick.hp <= 0) {
              remaining--;
              score += brick.maxHp * 10;
              sfx.score();
            } else {
              score += 5;
              sfx.hit();
            }
            onScore(score);
            setHud(`Score ${score} · Lives ${lives}`);
            const prevY = by - bvy;
            if (prevY <= brick.y || prevY >= brick.y + brick.h) bvy *= -1;
            else bvx *= -1;
            break;
          }
        }

        if (remaining === 0) {
          done = true;
          sfx.win();
          onFinish({ title: 'Board Cleared', subtitle: 'Every brick destroyed.', score, won: true });
          return;
        }

        if (by > H + 12) {
          lives -= 1;
          sfx.error();
          if (lives <= 0) {
            done = true;
            sfx.lose();
            onFinish({ title: 'Out of Lives', subtitle: 'Good rally.', score, won: false });
            return;
          }
          bx = W / 2;
          by = H - 70;
          bvx = 4 * (Math.random() < 0.5 ? -1 : 1);
          bvy = -4.2;
          setHud(`Score ${score} · Lives ${lives}`);
        }

        // Draw
        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);

        bricks.forEach((b) => {
          if (b.hp <= 0) return;
          ctx.fillStyle = b.color;
          ctx.globalAlpha = b.hp === 1 ? 0.85 : b.hp === 2 ? 0.6 : 0.4;
          ctx.beginPath();
          ctx.roundRect(b.x, b.y, b.w, b.h, 5);
          ctx.fill();
          if (b.hp > 1) {
            ctx.globalAlpha = 0.9;
            ctx.fillStyle = '#fff';
            ctx.font = '600 11px JetBrains Mono, monospace';
            ctx.textAlign = 'center';
            ctx.fillText(String(b.hp), b.x + b.w / 2, b.y + 15);
          }
        });
        ctx.globalAlpha = 1;

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.roundRect(px, H - 24, pw, 10, 5);
        ctx.fill();

        ctx.fillStyle = game.accent;
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };

      raf = requestAnimationFrame(loop);
    } else if (isSquash) {
      let py = H / 2 - 44;
      const ph = 88;
      let bx = W / 2;
      let by = H / 2;
      let bvx = 5;
      let bvy = 3.2;
      let score = 0;

      onStatus('Keep the ball off the left wall');
      setHud('Rally 0');

      const loop = () => {
        if (done) return;
        if (keys.has('arrowup') || keys.has('w')) py -= 8;
        else if (keys.has('arrowdown') || keys.has('s')) py += 8;
        else py = pointerY - ph / 2;
        py = Math.max(8, Math.min(H - ph - 8, py));

        bx += bvx;
        by += bvy;
        if (by < 8 || by > H - 8) {
          bvy *= -1;
          sfx.move();
        }
        if (bx > W - 16) {
          bvx = -Math.abs(bvx);
          sfx.move();
        }
        if (bx <= 32 && bx >= 16 && by >= py - 6 && by <= py + ph + 6 && bvx < 0) {
          bvx = Math.min(11.5, Math.abs(bvx) * 1.05);
          bvy += (by - (py + ph / 2)) * 0.06;
          score += 1;
          setHud(`Rally ${score}`);
          onScore(score);
          sfx.score();
        }
        if (bx < 0) {
          done = true;
          sfx.lose();
          onFinish({ title: 'Missed Return', subtitle: `Total rallies: ${score}`, score, won: false });
          return;
        }

        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);
        ctx.fillStyle = 'rgba(255,255,255,0.08)';
        ctx.fillRect(W - 14, 0, 14, H);
        ctx.fillStyle = game.accent;
        ctx.beginPath();
        ctx.roundRect(18, py, 10, ph, 5);
        ctx.fill();
        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(bx, by, 8, 0, Math.PI * 2);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    } else {
      // Pong vs AI or Pong 2P
      let p1y = H / 2 - 42;
      let p2y = H / 2 - 42;
      const ph = 84;
      let bx = W / 2;
      let by = H / 2;
      let bvx = 4.8 * (Math.random() < 0.5 ? -1 : 1);
      let bvy = (Math.random() - 0.5) * 4;
      let s1 = 0;
      let s2 = 0;
      const target = 5;

      onStatus(isPong2p ? 'P1: W/S · P2: Up/Down' : 'Move pointer or W/S · First to 5');
      setHud('0 : 0');

      const resetBall = (dir: number) => {
        bx = W / 2;
        by = H / 2;
        bvx = 4.8 * dir;
        bvy = (Math.random() - 0.5) * 4.5;
      };

      const loop = () => {
        if (done) return;

        if (isPong2p) {
          if (keys.has('w')) p1y -= 7.5;
          if (keys.has('s')) p1y += 7.5;
          if (keys.has('arrowup')) p2y -= 7.5;
          if (keys.has('arrowdown')) p2y += 7.5;
        } else {
          if (keys.has('w') || keys.has('arrowup')) p1y -= 7.5;
          else if (keys.has('s') || keys.has('arrowdown')) p1y += 7.5;
          else p1y = pointerY - ph / 2;
          p2y += (by - ph / 2 - p2y) * 0.085;
        }

        p1y = Math.max(8, Math.min(H - ph - 8, p1y));
        p2y = Math.max(8, Math.min(H - ph - 8, p2y));

        bx += bvx;
        by += bvy;

        if (by < 8 || by > H - 8) {
          bvy *= -1;
          sfx.move();
        }
        if (bx <= 32 && bx >= 16 && by >= p1y - 6 && by <= p1y + ph + 6 && bvx < 0) {
          bvx = Math.min(10.5, Math.abs(bvx) * 1.05);
          bvy += (by - (p1y + ph / 2)) * 0.05;
          sfx.pop();
        }
        if (bx >= W - 32 && bx <= W - 16 && by >= p2y - 6 && by <= p2y + ph + 6 && bvx > 0) {
          bvx = -Math.min(10.5, Math.abs(bvx) * 1.05);
          bvy += (by - (p2y + ph / 2)) * 0.05;
          sfx.pop();
        }

        if (bx < 0 || bx > W) {
          if (bx < 0) {
            s2++;
            resetBall(1);
          } else {
            s1++;
            onScore(s1);
            resetBall(-1);
          }
          setHud(`${s1} : ${s2}`);
          sfx.score();

          if (s1 >= target || s2 >= target) {
            done = true;
            const won = s1 >= target;
            if (won) sfx.win();
            else sfx.lose();
            onFinish({
              title: isPong2p
                ? won
                  ? 'Player 1 Wins'
                  : 'Player 2 Wins'
                : won
                ? 'Victory'
                : 'AI Wins',
              subtitle: `Final score ${s1} – ${s2}`,
              score: s1,
              won,
            });
            return;
          }
        }

        ctx.fillStyle = '#0d0f15';
        ctx.fillRect(0, 0, W, H);
        ctx.setLineDash([6, 10]);
        ctx.strokeStyle = 'rgba(255,255,255,0.12)';
        ctx.beginPath();
        ctx.moveTo(W / 2, 0);
        ctx.lineTo(W / 2, H);
        ctx.stroke();
        ctx.setLineDash([]);

        ctx.fillStyle = '#a5b4fc';
        ctx.beginPath();
        ctx.roundRect(18, p1y, 10, ph, 5);
        ctx.fill();

        ctx.fillStyle = '#6ee7b7';
        ctx.beginPath();
        ctx.roundRect(W - 28, p2y, 10, ph, 5);
        ctx.fill();

        ctx.fillStyle = '#f8fafc';
        ctx.beginPath();
        ctx.arc(bx, by, 7.5, 0, Math.PI * 2);
        ctx.fill();

        raf = requestAnimationFrame(loop);
      };
      raf = requestAnimationFrame(loop);
    }

    return () => {
      done = true;
      cancelAnimationFrame(raf);
      canvas.removeEventListener('pointermove', handlePointer);
      canvas.removeEventListener('pointerdown', handlePointer);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [game.accent, isBreakout, isPong2p, isSquash, onFinish, onScore, onStatus, restartSignal, variant]);

  return (
    <div className="flex w-full flex-col items-center gap-3">
      <div className="font-mono-num text-sm text-zinc-200">{hud}</div>
      <canvas
        ref={canvasRef}
        width={640}
        height={380}
        className="w-full max-w-[580px] aspect-[640/380] rounded-xl border border-white/[0.08] bg-[#0d0f15] touch-game cursor-none"
      />
    </div>
  );
};
