"use client";

import { useEffect, useRef, useState } from "react";

export default function DriftGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [score, setScore] = useState(0);
  const [speed, setSpeed] = useState(0);
  const [driftMultiplier, setDriftMultiplier] = useState(1);
  const [nitro, setNitro] = useState(100);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    // Game state
    const game = {
      car: {
        x: canvas.width / 2,
        y: canvas.height / 2,
        width: 40,
        height: 80,
        angle: 0,
        speed: 0,
        maxSpeed: 8,
        acceleration: 0.2,
        friction: 0.96,
        turnSpeed: 0.05,
        drifting: false,
        driftAngle: 0,
        driftScore: 0,
        nitro: 100,
        maxNitro: 100,
        usingNitro: false,
      },
      keys: {
        up: false,
        down: false,
        left: false,
        right: false,
        space: false,
        shift: false,
      },
      driftMarks: [] as Array<{ x: number; y: number; angle: number; opacity: number }>,
      nitroParticles: [] as Array<{ x: number; y: number; vx: number; vy: number; life: number }>,
      totalScore: 0,
      multiplier: 1,
    };

    // Keyboard controls
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":
          game.keys.up = true;
          break;
        case "ArrowDown":
          game.keys.down = true;
          break;
        case "ArrowLeft":
          game.keys.left = true;
          break;
        case "ArrowRight":
          game.keys.right = true;
          break;
        case " ":
          game.keys.space = true;
          e.preventDefault();
          break;
        case "Shift":
          game.keys.shift = true;
          e.preventDefault();
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.key) {
        case "ArrowUp":
          game.keys.up = false;
          break;
        case "ArrowDown":
          game.keys.down = false;
          break;
        case "ArrowLeft":
          game.keys.left = false;
          break;
        case "ArrowRight":
          game.keys.right = false;
          break;
        case " ":
          game.keys.space = false;
          break;
        case "Shift":
          game.keys.shift = false;
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    // Draw the Skyline R34
    const drawCar = () => {
      ctx.save();
      ctx.translate(game.car.x, game.car.y);
      ctx.rotate(game.car.angle);

      // Nitro glow effect
      if (game.car.usingNitro) {
        ctx.shadowColor = "#00FFFF";
        ctx.shadowBlur = 20;
      }

      // Car body - Bayside Blue (iconic color)
      ctx.fillStyle = game.car.usingNitro ? "#00FFFF" : "#00BFFF";
      ctx.fillRect(-game.car.width / 2, -game.car.height / 2, game.car.width, game.car.height);

      // Hood
      ctx.fillStyle = game.car.usingNitro ? "#00CCCC" : "#0099CC";
      ctx.fillRect(-game.car.width / 2, -game.car.height / 2, game.car.width, 20);

      // Windows
      ctx.fillStyle = "rgba(0, 0, 0, 0.7)";
      ctx.fillRect(-game.car.width / 2 + 5, -game.car.height / 2 + 10, game.car.width - 10, 15);
      ctx.fillRect(-game.car.width / 2 + 5, game.car.height / 2 - 25, game.car.width - 10, 15);

      // Wheels
      ctx.fillStyle = "#222";
      ctx.fillRect(-game.car.width / 2 - 3, -game.car.height / 2 + 10, 6, 12);
      ctx.fillRect(game.car.width / 2 - 3, -game.car.height / 2 + 10, 6, 12);
      ctx.fillRect(-game.car.width / 2 - 3, game.car.height / 2 - 22, 6, 12);
      ctx.fillRect(game.car.width / 2 - 3, game.car.height / 2 - 22, 6, 12);

      // Headlights
      ctx.fillStyle = "#FFFF00";
      ctx.fillRect(-game.car.width / 2 + 5, -game.car.height / 2, 10, 3);
      ctx.fillRect(game.car.width / 2 - 15, -game.car.height / 2, 10, 3);

      // Tail lights - blue when nitro active
      ctx.fillStyle = game.car.usingNitro ? "#00FFFF" : "#FF0000";
      ctx.fillRect(-game.car.width / 2 + 5, game.car.height / 2 - 3, 10, 3);
      ctx.fillRect(game.car.width / 2 - 15, game.car.height / 2 - 3, 10, 3);

      // R34 spoiler
      ctx.fillStyle = game.car.usingNitro ? "#00CCCC" : "#0099CC";
      ctx.fillRect(-game.car.width / 2, game.car.height / 2 - 5, game.car.width, 3);

      ctx.shadowBlur = 0;
      ctx.restore();
    };

    // Draw nitro particles
    const drawNitroParticles = () => {
      game.nitroParticles.forEach((particle, index) => {
        ctx.save();
        ctx.globalAlpha = particle.life;
        ctx.fillStyle = "#00FFFF";
        ctx.beginPath();
        ctx.arc(particle.x, particle.y, 3, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();

        // Update particle
        particle.x += particle.vx;
        particle.y += particle.vy;
        particle.life -= 0.02;

        if (particle.life <= 0) {
          game.nitroParticles.splice(index, 1);
        }
      });
    };

    // Draw drift marks
    const drawDriftMarks = () => {
      game.driftMarks.forEach((mark, index) => {
        ctx.save();
        ctx.translate(mark.x, mark.y);
        ctx.rotate(mark.angle);
        ctx.globalAlpha = mark.opacity;
        ctx.fillStyle = "#333";
        ctx.fillRect(-2, -8, 4, 16);
        ctx.restore();

        // Fade out marks
        mark.opacity -= 0.005;
        if (mark.opacity <= 0) {
          game.driftMarks.splice(index, 1);
        }
      });
    };

    // Update game physics
    const update = () => {
      // Nitro system
      game.car.usingNitro = game.keys.shift && game.car.nitro > 0 && game.keys.up;
      
      if (game.car.usingNitro) {
        game.car.nitro -= 0.5;
        if (game.car.nitro < 0) game.car.nitro = 0;

        // Create nitro particles
        for (let i = 0; i < 3; i++) {
          const angle = game.car.angle + Math.PI + (Math.random() - 0.5) * 0.5;
          game.nitroParticles.push({
            x: game.car.x - Math.sin(game.car.angle) * 40,
            y: game.car.y + Math.cos(game.car.angle) * 40,
            vx: Math.sin(angle) * (Math.random() * 2 + 1),
            vy: -Math.cos(angle) * (Math.random() * 2 + 1),
            life: 1,
          });
        }
      } else {
        // Recharge nitro slowly when not using
        game.car.nitro += 0.05;
        if (game.car.nitro > game.car.maxNitro) game.car.nitro = game.car.maxNitro;
      }

      // Acceleration
      const accelBoost = game.car.usingNitro ? 2.5 : 1;
      const maxSpeedBoost = game.car.usingNitro ? 1.8 : 1;
      
      if (game.keys.up) {
        game.car.speed += game.car.acceleration * accelBoost;
      }
      if (game.keys.down) {
        game.car.speed -= game.car.acceleration * 0.5;
      }

      // Limit speed
      game.car.speed = Math.max(
        -game.car.maxSpeed / 2,
        Math.min(game.car.maxSpeed * maxSpeedBoost, game.car.speed)
      );

      // Apply friction
      game.car.speed *= game.car.friction;

      // Drifting mechanics
      const isDrifting = game.keys.space && Math.abs(game.car.speed) > 3;
      game.car.drifting = isDrifting;

      let turnMultiplier = 1;
      if (isDrifting) {
        turnMultiplier = 2.5;
        game.car.driftAngle += (game.keys.left ? -0.08 : game.keys.right ? 0.08 : 0);
        game.car.driftAngle *= 0.95;

        // Add drift marks
        if (Math.random() > 0.5) {
          game.driftMarks.push({
            x: game.car.x,
            y: game.car.y,
            angle: game.car.angle + Math.PI / 2,
            opacity: 0.8,
          });
        }

        // Calculate drift score and recharge nitro faster while drifting
        const driftAmount = Math.abs(game.car.driftAngle) * Math.abs(game.car.speed);
        game.car.driftScore += driftAmount;
        game.multiplier = Math.min(5, 1 + Math.floor(game.car.driftScore / 100));
        game.totalScore += driftAmount * game.multiplier;
        
        // Recharge nitro while drifting!
        game.car.nitro += 0.3;
        if (game.car.nitro > game.car.maxNitro) game.car.nitro = game.car.maxNitro;
      } else {
        if (game.car.driftScore > 0) {
          game.car.driftScore = 0;
          game.multiplier = 1;
        }
        game.car.driftAngle *= 0.9;
      }

      // Turning
      if (game.keys.left && Math.abs(game.car.speed) > 0.5) {
        game.car.angle -= game.car.turnSpeed * turnMultiplier;
      }
      if (game.keys.right && Math.abs(game.car.speed) > 0.5) {
        game.car.angle += game.car.turnSpeed * turnMultiplier;
      }

      // Movement with drift angle
      const effectiveAngle = game.car.angle + game.car.driftAngle;
      game.car.x += Math.sin(effectiveAngle) * game.car.speed;
      game.car.y -= Math.cos(effectiveAngle) * game.car.speed;

      // Wrap around screen
      if (game.car.x < 0) game.car.x = canvas.width;
      if (game.car.x > canvas.width) game.car.x = 0;
      if (game.car.y < 0) game.car.y = canvas.height;
      if (game.car.y > canvas.height) game.car.y = 0;

      // Update React state
      setScore(Math.floor(game.totalScore));
      setSpeed(Math.abs(game.car.speed));
      setDriftMultiplier(game.multiplier);
      setNitro(Math.floor(game.car.nitro));
    };

    // Draw race track
    const drawTrack = () => {
      // Background - asphalt
      ctx.fillStyle = "#2a2a2a";
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Track pattern
      ctx.strokeStyle = "#444";
      ctx.lineWidth = 2;
      ctx.setLineDash([10, 10]);

      // Center line
      ctx.beginPath();
      ctx.moveTo(canvas.width / 2, 0);
      ctx.lineTo(canvas.width / 2, canvas.height);
      ctx.stroke();

      ctx.beginPath();
      ctx.moveTo(0, canvas.height / 2);
      ctx.lineTo(canvas.width, canvas.height / 2);
      ctx.stroke();

      // Track boundaries
      ctx.setLineDash([]);
      ctx.strokeStyle = "#FFD700";
      ctx.lineWidth = 4;
      ctx.strokeRect(20, 20, canvas.width - 40, canvas.height - 40);

      // Inner track
      ctx.strokeStyle = "#FFD700";
      ctx.lineWidth = 4;
      ctx.strokeRect(100, 100, canvas.width - 200, canvas.height - 200);
    };

    // Main game loop
    const gameLoop = () => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);

      drawTrack();
      drawDriftMarks();
      drawNitroParticles();
      drawCar();
      update();

      requestAnimationFrame(gameLoop);
    };

    gameLoop();

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-black p-4">
      <div className="mb-4 text-center">
        <h1 className="text-4xl font-bold text-blue-400 mb-2">
          SKYLINE R34 DRIFT KING
        </h1>
        <p className="text-zinc-400 text-sm">Brian O&apos;Conner Edition</p>
      </div>

      <div className="relative mb-4">
        <canvas
          ref={canvasRef}
          width={800}
          height={600}
          className="border-4 border-blue-500 rounded-lg shadow-2xl shadow-blue-500/50"
        />
        
        {/* HUD Overlay */}
        <div className="absolute top-4 left-4 bg-black/80 p-4 rounded-lg border-2 border-blue-500">
          <div className="text-blue-400 font-mono">
            <div className="text-2xl font-bold">SCORE: {score}</div>
            <div className="text-sm mt-1">SPEED: {speed.toFixed(1)}</div>
            {driftMultiplier > 1 && (
              <div className="text-yellow-400 text-lg font-bold animate-pulse">
                DRIFT x{driftMultiplier}!
              </div>
            )}
            
            {/* Nitro Bar */}
            <div className="mt-3">
              <div className="text-xs mb-1 text-cyan-400">NITRO</div>
              <div className="w-32 h-4 bg-zinc-800 border border-cyan-500 rounded">
                <div
                  className="h-full bg-gradient-to-r from-cyan-500 to-blue-500 rounded transition-all"
                  style={{ width: `${nitro}%` }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-zinc-900 p-6 rounded-lg border-2 border-blue-500 max-w-2xl">
        <h2 className="text-xl font-bold text-blue-400 mb-3">CONTROLS</h2>
        <div className="grid grid-cols-2 gap-4 text-zinc-300 text-sm">
          <div>
            <span className="text-blue-400">↑</span> Accelerate
          </div>
          <div>
            <span className="text-blue-400">↓</span> Brake/Reverse
          </div>
          <div>
            <span className="text-blue-400">←/→</span> Steer
          </div>
          <div>
            <span className="text-blue-400">SPACE</span> Drift
          </div>
          <div>
            <span className="text-cyan-400">SHIFT</span> Nitro Boost
          </div>
        </div>
        <p className="text-zinc-400 text-xs mt-4">
          Hold SPACE while turning to drift! Chain drifts for multiplier bonuses!
        </p>
        <p className="text-cyan-400 text-xs mt-2 font-bold">
          🔥 Drift to recharge NITRO faster! Hold SHIFT + ↑ to activate!
        </p>
      </div>
    </div>
  );
}
