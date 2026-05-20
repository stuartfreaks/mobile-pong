'use client';

import { useEffect, useRef, useState } from 'react';

type GameState = 'ready' | 'playing' | 'paused' | 'gameover';

type Paddle = {
  x: number;
  y: number;
  w: number;
  h: number;
  speed: number;
};

type Ball = {
  x: number;
  y: number;
  r: number;
  vx: number;
  vy: number;
};

const BASE_WIDTH = 800;
const BASE_HEIGHT = 600;
const WINNING_SCORE = 7;

function clamp(value: number, min: number, max: number) {
  return Math.max(min, Math.min(max, value));
}

function makeBall(direction: 1 | -1): Ball {
  const speed = 5;
  const angle = Math.random() * (Math.PI / 3) - Math.PI / 6;

  return {
    x: BASE_WIDTH / 2,
    y: BASE_HEIGHT / 2,
    r: 10,
    vx: Math.cos(angle) * speed * direction,
    vy: Math.sin(angle) * speed,
  };
}

export default function PongGame() {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const animationRef = useRef<number | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchTargetYRef = useRef<number | null>(null);

  const stateRef = useRef<GameState>('ready');
  const playerScoreRef = useRef(0);
  const computerScoreRef = useRef(0);

  const playerRef = useRef<Paddle>({
    x: 24,
    y: BASE_HEIGHT / 2 - 55,
    w: 14,
    h: 110,
    speed: 8,
  });

  const computerRef = useRef<Paddle>({
    x: BASE_WIDTH - 38,
    y: BASE_HEIGHT / 2 - 55,
    w: 14,
    h: 110,
    speed: 5.4,
  });

  const ballRef = useRef<Ball | null>(null);

  const [gameState, setGameState] = useState<GameState>('ready');
  const [score, setScore] = useState({ player: 0, computer: 0 });

  function syncState(next: GameState) {
    stateRef.current = next;
    setGameState(next);
  }

  function resetRound(direction: 1 | -1) {
    playerRef.current.y = BASE_HEIGHT / 2 - playerRef.current.h / 2;
    computerRef.current.y = BASE_HEIGHT / 2 - computerRef.current.h / 2;
    ballRef.current = makeBall(direction);
  }

  function resetGame() {
    playerScoreRef.current = 0;
    computerScoreRef.current = 0;
    setScore({ player: 0, computer: 0 });
    resetRound(Math.random() > 0.5 ? 1 : -1);
    syncState('playing');
  }

  function drawCourt(ctx: CanvasRenderingContext2D) {
    ctx.clearRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    const gradient = ctx.createLinearGradient(0, 0, BASE_WIDTH, BASE_HEIGHT);
    gradient.addColorStop(0, '#101827');
    gradient.addColorStop(1, '#020617');
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.28)';
    ctx.lineWidth = 4;
    ctx.setLineDash([14, 16]);
    ctx.beginPath();
    ctx.moveTo(BASE_WIDTH / 2, 24);
    ctx.lineTo(BASE_WIDTH / 2, BASE_HEIGHT - 24);
    ctx.stroke();
    ctx.setLineDash([]);

    ctx.strokeStyle = 'rgba(255, 255, 255, 0.12)';
    ctx.lineWidth = 6;
    ctx.strokeRect(10, 10, BASE_WIDTH - 20, BASE_HEIGHT - 20);
  }

  function drawPaddle(ctx: CanvasRenderingContext2D, paddle: Paddle) {
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(paddle.x, paddle.y, paddle.w, paddle.h);
  }

  function drawBall(ctx: CanvasRenderingContext2D, ball: Ball) {
    ctx.beginPath();
    ctx.fillStyle = '#facc15';
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawScore(ctx: CanvasRenderingContext2D) {
    ctx.font =
      '700 64px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.textAlign = 'center';
    ctx.fillText(String(playerScoreRef.current), BASE_WIDTH / 2 - 100, 86);
    ctx.fillText(String(computerScoreRef.current), BASE_WIDTH / 2 + 100, 86);
  }

  function drawOverlay(ctx: CanvasRenderingContext2D) {
    if (stateRef.current === 'playing') return;

    ctx.fillStyle = 'rgba(2, 6, 23, 0.62)';
    ctx.fillRect(0, 0, BASE_WIDTH, BASE_HEIGHT);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font =
      '800 54px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';

    const title =
      stateRef.current === 'gameover'
        ? playerScoreRef.current > computerScoreRef.current
          ? 'You win!'
          : 'Computer wins'
        : stateRef.current === 'paused'
          ? 'Paused'
          : 'Pong';

    ctx.fillText(title, BASE_WIDTH / 2, BASE_HEIGHT / 2 - 36);

    ctx.font =
      '500 24px system-ui, -apple-system, BlinkMacSystemFont, sans-serif';
    ctx.fillStyle = 'rgba(255, 255, 255, 0.82)';
    ctx.fillText(
      'Tap to start · Drag left side to move',
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2 + 14,
    );
    ctx.fillText(
      'Keyboard: ↑ ↓ or W S · Space pauses',
      BASE_WIDTH / 2,
      BASE_HEIGHT / 2 + 50,
    );
  }

  function collide(ball: Ball, paddle: Paddle) {
    return (
      ball.x - ball.r < paddle.x + paddle.w &&
      ball.x + ball.r > paddle.x &&
      ball.y - ball.r < paddle.y + paddle.h &&
      ball.y + ball.r > paddle.y
    );
  }

  function update() {
    const player = playerRef.current;
    const computer = computerRef.current;
    const ball = ballRef.current;

    if (!ball) return;

    if (keysRef.current.ArrowUp || keysRef.current.KeyW) {
      player.y -= player.speed;
    }

    if (keysRef.current.ArrowDown || keysRef.current.KeyS) {
      player.y += player.speed;
    }

    if (touchTargetYRef.current !== null) {
      const target = touchTargetYRef.current - player.h / 2;
      player.y += (target - player.y) * 0.32;
    }

    player.y = clamp(player.y, 20, BASE_HEIGHT - player.h - 20);

    const computerTarget = ball.y - computer.h / 2;
    computer.y += (computerTarget - computer.y) * 0.065;
    computer.y = clamp(computer.y, 20, BASE_HEIGHT - computer.h - 20);

    ball.x += ball.vx;
    ball.y += ball.vy;

    if (ball.y - ball.r <= 20 || ball.y + ball.r >= BASE_HEIGHT - 20) {
      ball.vy *= -1;
      ball.y = clamp(ball.y, 20 + ball.r, BASE_HEIGHT - 20 - ball.r);
    }

    if (collide(ball, player) && ball.vx < 0) {
      const hit = (ball.y - (player.y + player.h / 2)) / (player.h / 2);
      ball.vx = Math.abs(ball.vx) * 1.045;
      ball.vy = hit * 7;
      ball.x = player.x + player.w + ball.r;
    }

    if (collide(ball, computer) && ball.vx > 0) {
      const hit = (ball.y - (computer.y + computer.h / 2)) / (computer.h / 2);
      ball.vx = -Math.abs(ball.vx) * 1.045;
      ball.vy = hit * 7;
      ball.x = computer.x - ball.r;
    }

    if (ball.x + ball.r < 0) {
      computerScoreRef.current += 1;
      setScore({
        player: playerScoreRef.current,
        computer: computerScoreRef.current,
      });

      if (computerScoreRef.current >= WINNING_SCORE) {
        syncState('gameover');
      } else {
        resetRound(-1);
      }
    }

    if (ball.x - ball.r > BASE_WIDTH) {
      playerScoreRef.current += 1;
      setScore({
        player: playerScoreRef.current,
        computer: computerScoreRef.current,
      });

      if (playerScoreRef.current >= WINNING_SCORE) {
        syncState('gameover');
      } else {
        resetRound(1);
      }
    }
  }

  function render() {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    drawCourt(ctx);
    drawScore(ctx);
    drawPaddle(ctx, playerRef.current);
    drawPaddle(ctx, computerRef.current);

    if (ballRef.current) {
      drawBall(ctx, ballRef.current);
    }

    drawOverlay(ctx);
  }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!ballRef.current) {
      ballRef.current = makeBall(Math.random() > 0.5 ? 1 : -1);
    }

    const loop = () => {
      if (stateRef.current === 'playing') {
        update();
      }

      render();
      animationRef.current = requestAnimationFrame(loop);
    };

    animationRef.current = requestAnimationFrame(loop);

    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);
  // eslint-disable-next-line react-hooks/exhaustive-deps
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      keysRef.current[event.code] = true;

      if (event.code === 'Space') {
        event.preventDefault();

        if (stateRef.current === 'playing') {
          syncState('paused');
        } else if (stateRef.current === 'paused') {
          syncState('playing');
        } else {
          resetGame();
        }
      }
    };

    const onKeyUp = (event: KeyboardEvent) => {
      keysRef.current[event.code] = false;
    };

    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);

    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  function getCanvasY(clientY: number) {
    const canvas = canvasRef.current;
    if (!canvas) return null;

    const rect = canvas.getBoundingClientRect();
    return ((clientY - rect.top) / rect.height) * BASE_HEIGHT;
  }

  function handlePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    event.currentTarget.setPointerCapture(event.pointerId);

    if (stateRef.current === 'ready' || stateRef.current === 'gameover') {
      resetGame();
    } else if (stateRef.current === 'paused') {
      syncState('playing');
    }

    const y = getCanvasY(event.clientY);
    if (y !== null) {
      touchTargetYRef.current = y;
    }
  }

  function handlePointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const y = getCanvasY(event.clientY);

    if (y !== null) {
      touchTargetYRef.current = y;
    }
  }

  function handlePointerUp() {
    touchTargetYRef.current = null;
  }

  return (
    <main className="min-h-screen overflow-hidden bg-slate-950 text-white">
      <section className="mx-auto flex min-h-screen w-full max-w-5xl flex-col items-center justify-center gap-4 p-4">
        <div className="flex w-full items-center justify-between gap-3 text-sm text-slate-300 sm:text-base">
          <div>
            <p className="text-xs uppercase tracking-[0.24em] text-slate-500">
              Stuartfreaks
            </p>
            <h1 className="text-2xl font-black sm:text-4xl">Mobile Pong</h1>
          </div>

          <div className="rounded-2xl border border-white/10 bg-white/5 px-4 py-2 text-right shadow-2xl">
            <p className="text-xs uppercase tracking-[0.18em] text-slate-400">
              Score
            </p>
            <p className="text-xl font-bold">
              {score.player} — {score.computer}
            </p>
          </div>
        </div>

        <div
          className="relative aspect-[4/3] w-full max-w-[900px] touch-none select-none overflow-hidden rounded-3xl border border-white/10 bg-black shadow-2xl"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
        >
          <canvas
            ref={canvasRef}
            width={BASE_WIDTH}
            height={BASE_HEIGHT}
            className="h-full w-full"
            aria-label="Pong game canvas"
          />

          <div className="pointer-events-none absolute bottom-3 left-3 right-3 flex items-center justify-between text-xs text-white/50 sm:text-sm">
            <span>
              {gameState === 'playing' ? 'Drag to play' : 'Tap to start'}
            </span>
            <span>First to {WINNING_SCORE}</span>
          </div>
        </div>

        <div className="flex flex-wrap justify-center gap-2 text-center text-xs text-slate-400 sm:text-sm">
          <span className="rounded-full bg-white/5 px-3 py-1">
            Phone: drag up/down
          </span>
          <span className="rounded-full bg-white/5 px-3 py-1">
            Desktop: ↑ ↓ / W S
          </span>
          <span className="rounded-full bg-white/5 px-3 py-1">
            Space: pause
          </span>
        </div>
      </section>
    </main>
  );
}
