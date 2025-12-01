import React, { useRef, useEffect, useState, useCallback } from 'react';
import { GameState, Platform, Banana, Particle, Bonus, GameSettings } from '../types';

interface GameCanvasProps {
  gameState: GameState;
  setScore: (score: number) => void;
  onGameOver: () => void;
  controlState: { left: boolean; right: boolean; jump: boolean };
  settings: GameSettings;
}

const GRAVITY = 0.4;
const JUMP_FORCE = -11;
const SPRING_FORCE = -18;
const MOVE_SPEED = 5;
const FRICTION = 0.85;
const TERMINAL_VELOCITY = 15;

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, setScore, onGameOver, controlState, settings }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(0);
  const scoreRef = useRef<number>(0);

  // Game State Refs
  const playerRef = useRef({
    x: 0,
    y: 0,
    vx: 0,
    vy: 0,
    width: 40,
    height: 60,
    isGrounded: false,
    facingRight: true,
    frame: 0,
    magnetTimer: 0
  });

  const platformsRef = useRef<Platform[]>([]);
  const bananasRef = useRef<Banana[]>([]);
  const bonusesRef = useRef<Bonus[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const cameraYRef = useRef(0);
  const maxAltitudeRef = useRef(0);

  // --- Helper: Particle System ---
  const createParticles = (x: number, y: number, count: number, type: 'leaf' | 'dust' | 'sparkle', color: string) => {
    if (!settings.particlesEnabled) return;
    
    for (let i = 0; i < count; i++) {
      particlesRef.current.push({
        id: Math.random().toString(36),
        x,
        y,
        vx: (Math.random() - 0.5) * 4,
        vy: (Math.random() - 0.5) * 4,
        life: 1.0,
        maxLife: 1.0,
        size: Math.random() * 5 + 2,
        color,
        type
      });
    }
  };

  const initGame = useCallback((canvas: HTMLCanvasElement) => {
    const { width, height } = canvas;
    
    playerRef.current = {
      x: width / 2 - 20,
      y: height - 150,
      vx: 0,
      vy: 0,
      width: 40,
      height: 60,
      isGrounded: false,
      facingRight: true,
      frame: 0,
      magnetTimer: 0
    };

    scoreRef.current = 0;
    setScore(0);
    cameraYRef.current = 0;
    maxAltitudeRef.current = 0;
    platformsRef.current = [];
    bananasRef.current = [];
    bonusesRef.current = [];
    particlesRef.current = [];
    
    // Base platform
    platformsRef.current.push({
      id: 'base',
      x: 0,
      y: height - 50,
      width: width,
      height: 50,
      type: 'normal'
    });

    let currentY = height - 150;
    while (currentY > -height) {
      generatePlatform(currentY, width);
      currentY -= 90 + Math.random() * 50;
    }
  }, [setScore]);

  const generatePlatform = (yLevel: number, canvasWidth: number) => {
    const width = 80 + Math.random() * 60;
    const x = Math.random() * (canvasWidth - width);
    
    const rand = Math.random();
    let type: Platform['type'] = 'normal';
    
    if (rand > 0.9) type = 'moving';
    else if (rand > 0.8) type = 'breakable';
    else if (rand > 0.7) type = 'spring';

    platformsRef.current.push({
      id: Math.random().toString(36),
      x,
      y: yLevel,
      width,
      height: 20,
      type,
      active: true
    });

    // Items spawning
    const itemRand = Math.random();
    if (itemRand > 0.4) {
      bananasRef.current.push({
        id: Math.random().toString(36),
        x: x + width / 2 - 15,
        y: yLevel - 40,
        width: 30,
        height: 30,
        collected: false
      });
    } else if (itemRand < 0.05) {
       // Rare bonus spawn
       bonusesRef.current.push({
         id: Math.random().toString(36),
         x: x + width / 2 - 15,
         y: yLevel - 40,
         width: 30,
         height: 30,
         type: 'magnet',
         collected: false,
         timer: 600 // 10 seconds approx
       });
    }
  };

  const update = useCallback((canvas: HTMLCanvasElement) => {
    if (gameState !== GameState.PLAYING) return;

    const player = playerRef.current;
    const { width, height } = canvas;

    // --- Physics ---
    if (controlState.right) {
      player.vx += 0.8;
      player.facingRight = true;
    }
    if (controlState.left) {
      player.vx -= 0.8;
      player.facingRight = false;
    }
    
    player.vx *= FRICTION;
    player.x += player.vx;

    // Wrapping
    if (player.x + player.width < 0) player.x = width;
    if (player.x > width) player.x = -player.width;

    player.vy += GRAVITY;
    if (player.vy > TERMINAL_VELOCITY) player.vy = TERMINAL_VELOCITY;
    
    // Jump Logic
    if (controlState.jump && player.isGrounded) {
      player.vy = JUMP_FORCE;
      player.isGrounded = false;
      createParticles(player.x + 20, player.y + 60, 5, 'dust', '#e6dcb8');
    }

    player.y += player.vy;
    player.isGrounded = false;

    // --- Camera ---
    const cameraThreshold = height * 0.5;
    if (player.y < cameraThreshold) {
      const diff = cameraThreshold - player.y;
      player.y = cameraThreshold;
      
      platformsRef.current.forEach(p => p.y += diff);
      bananasRef.current.forEach(b => b.y += diff);
      bonusesRef.current.forEach(b => b.y += diff);
      particlesRef.current.forEach(p => p.y += diff);
      
      cameraYRef.current += diff; // For parallax background
      maxAltitudeRef.current += diff;
      
      const highestPlatformY = Math.min(...platformsRef.current.map(p => p.y));
      if (highestPlatformY > 50) {
        generatePlatform(highestPlatformY - (90 + Math.random() * 50), width);
      }

      // Cleanup
      platformsRef.current = platformsRef.current.filter(p => p.y < height + 100);
      bananasRef.current = bananasRef.current.filter(b => b.y < height + 100);
      bonusesRef.current = bonusesRef.current.filter(b => b.y < height + 100);
    }

    // --- Platforms Collision & Logic ---
    if (player.vy >= 0) { 
      platformsRef.current.forEach(p => {
        if (p.type === 'breakable' && !p.active) return;

        if (
          player.x + player.width > p.x + 5 &&
          player.x < p.x + p.width - 5 &&
          player.y + player.height >= p.y &&
          player.y + player.height <= p.y + p.height + player.vy + 5
        ) {
          player.y = p.y - player.height;
          player.vy = 0;
          player.isGrounded = true;

          if (p.type === 'spring') {
            player.vy = SPRING_FORCE;
            player.isGrounded = false;
            createParticles(p.x + p.width/2, p.y, 8, 'sparkle', '#FFF');
          } else if (p.type === 'breakable') {
             // Break after landing
             setTimeout(() => { p.active = false; }, 200);
          }
        }
      });
    }

    // Move Moving Platforms
    platformsRef.current.forEach(p => {
      if (p.type === 'moving') {
        p.x += Math.sin(Date.now() / 500) * 2;
      }
    });

    // --- Bonuses & Items ---
    // Magnet Effect
    if (player.magnetTimer > 0) {
      player.magnetTimer--;
      bananasRef.current.forEach(b => {
        if (!b.collected) {
            const dx = (player.x + player.width/2) - (b.x + b.width/2);
            const dy = (player.y + player.height/2) - (b.y + b.height/2);
            const dist = Math.sqrt(dx*dx + dy*dy);
            if (dist < 200) {
                b.x += dx * 0.1;
                b.y += dy * 0.1;
            }
        }
      });
    }

    // Banana Collision
    bananasRef.current.forEach(b => {
      if (!b.collected &&
          player.x < b.x + b.width &&
          player.x + player.width > b.x &&
          player.y < b.y + b.height &&
          player.y + player.height > b.y) {
        b.collected = true;
        scoreRef.current += 1;
        setScore(scoreRef.current);
        createParticles(b.x + 15, b.y + 15, 5, 'sparkle', '#FFEB3B');
      }
    });

    // Bonus Collision
    bonusesRef.current.forEach(b => {
      if (!b.collected &&
          player.x < b.x + b.width &&
          player.x + player.width > b.x &&
          player.y < b.y + b.height &&
          player.y + player.height > b.y) {
        b.collected = true;
        if (b.type === 'magnet') {
            player.magnetTimer = 600; // Activate magnet
        }
        createParticles(b.x + 15, b.y + 15, 10, 'sparkle', '#E040FB');
      }
    });

    // --- Particles ---
    particlesRef.current.forEach(p => {
      p.x += p.vx;
      p.y += p.vy;
      p.vy += 0.1; // gravity
      p.life -= 0.02;
    });
    particlesRef.current = particlesRef.current.filter(p => p.life > 0);

    // --- Game Over ---
    if (player.y > height) {
        onGameOver();
    }

    player.frame++;

  }, [gameState, controlState, setScore, onGameOver, settings.particlesEnabled]);

  const draw = useCallback((canvas: HTMLCanvasElement, ctx: CanvasRenderingContext2D) => {
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);

    // --- Background (Parallax) ---
    const camY = cameraYRef.current;
    
    // Sky Gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, height);
    gradient.addColorStop(0, "#1b4332"); // Deep Jungle Green
    gradient.addColorStop(1, "#2d6a4f"); 
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, width, height);

    // Distant Trees (Parallax layer 1 - Moves slow)
    ctx.save();
    ctx.translate(0, (camY * 0.2) % height); // Parallax movement
    ctx.fillStyle = "#081c15";
    for(let i=0; i<width; i+= 100) {
       // Draw simple tree shapes
       ctx.beginPath();
       ctx.moveTo(i, height);
       ctx.lineTo(i + 30, height - 200);
       ctx.lineTo(i + 60, height);
       ctx.fill();
       // Also draw above and below to cover scrolling gaps
       ctx.beginPath();
       ctx.moveTo(i, height - height); // Shifted up
       ctx.lineTo(i + 30, height - 200 - height);
       ctx.lineTo(i + 60, height - height);
       ctx.fill();
    }
    ctx.restore();

    // Closer Vines/Trees (Parallax layer 2)
    ctx.save();
    ctx.translate(0, (camY * 0.5) % height);
    ctx.strokeStyle = "rgba(40, 100, 40, 0.3)";
    ctx.lineWidth = 8;
    for (let i = 0; i < 4; i++) {
      const xPos = i * (width/3);
      ctx.beginPath();
      ctx.moveTo(xPos, -height);
      ctx.bezierCurveTo(xPos + 50, 0, xPos - 50, height/2, xPos, height * 2);
      ctx.stroke();
    }
    ctx.restore();

    // --- Game World ---
    
    // Platforms
    platformsRef.current.forEach(p => {
      if (p.type === 'breakable' && !p.active) return;

      // Branch texture
      ctx.fillStyle = p.type === 'breakable' ? "#8D6E63" : "#5D4037";
      if (p.type === 'moving') ctx.fillStyle = "#4E342E"; // Darker for moving
      
      // Shadow
      ctx.beginPath();
      ctx.roundRect(p.x + 4, p.y + 4, p.width, p.height, 6);
      ctx.fillStyle = "rgba(0,0,0,0.3)";
      ctx.fill();

      // Main body
      ctx.fillStyle = p.type === 'breakable' ? "#A1887F" : "#795548";
      ctx.beginPath();
      ctx.roundRect(p.x, p.y, p.width, p.height, 6);
      ctx.fill();

      // Texture details (wood grain)
      ctx.fillStyle = "rgba(0,0,0,0.1)";
      ctx.fillRect(p.x + 10, p.y + 5, p.width - 20, 3);

      // Spring Platform Special
      if (p.type === 'spring') {
         ctx.fillStyle = "#FF5252";
         ctx.fillRect(p.x + p.width/2 - 10, p.y - 5, 20, 5);
      }

      // Moss on top (normal platforms)
      if (p.type === 'normal' || p.type === 'moving') {
        ctx.fillStyle = "#66BB6A";
        ctx.beginPath();
        ctx.arc(p.x + 10, p.y, 8, 0, Math.PI, true);
        ctx.arc(p.x + 25, p.y, 6, 0, Math.PI, true);
        ctx.arc(p.x + p.width - 10, p.y, 8, 0, Math.PI, true);
        ctx.fill();
      }
    });

    // Bananas
    bananasRef.current.forEach(b => {
      if (b.collected) return;
      ctx.save();
      ctx.translate(b.x + b.width/2, b.y + b.height/2);
      ctx.rotate(Math.sin(Date.now() / 200) * 0.2);
      
      // Glow
      ctx.shadowColor = "#FFEA00";
      ctx.shadowBlur = 15;
      
      ctx.fillStyle = "#FFEB3B";
      ctx.strokeStyle = "#FBC02D";
      ctx.lineWidth = 2;
      
      ctx.beginPath();
      ctx.arc(0, 0, 12, 0.5, Math.PI - 0.5);
      ctx.stroke();
      ctx.fill();
      
      ctx.restore();
    });

    // Bonuses
    bonusesRef.current.forEach(b => {
        if (b.collected) return;
        ctx.save();
        ctx.translate(b.x + b.width/2, b.y + b.height/2);
        const scale = 1 + Math.sin(Date.now() / 150) * 0.1;
        ctx.scale(scale, scale);

        if (b.type === 'magnet') {
            ctx.shadowColor = "#E040FB";
            ctx.shadowBlur = 20;
            // Draw Magnet shape U
            ctx.fillStyle = "#D50000"; // Red
            ctx.fillRect(-10, -10, 8, 20);
            ctx.fillRect(2, -10, 8, 20);
            ctx.fillRect(-10, 5, 20, 5);
            // Tips
            ctx.fillStyle = "#E0E0E0";
            ctx.fillRect(-10, 10, 8, 5);
            ctx.fillRect(2, 10, 8, 5);
        }
        ctx.restore();
    });

    // Player (Alik)
    const p = playerRef.current;
    ctx.save();
    ctx.translate(p.x + p.width/2, p.y + p.height/2);
    
    // Flip if facing left
    if (!p.facingRight) ctx.scale(-1, 1);

    // Magnet Aura
    if (p.magnetTimer > 0) {
        ctx.beginPath();
        ctx.arc(0, 0, 40, 0, Math.PI*2);
        ctx.strokeStyle = `rgba(224, 64, 251, ${0.3 + Math.sin(Date.now()/100)*0.2})`;
        ctx.lineWidth = 3;
        ctx.stroke();
    }

    // 1. Body (Orange Hoodie)
    ctx.shadowBlur = 0;
    ctx.fillStyle = "#FF5722";
    ctx.beginPath();
    ctx.roundRect(-12, -10, 24, 28, 4);
    ctx.fill();
    
    // Hoodie details (pocket)
    ctx.fillStyle = "#E64A19";
    ctx.fillRect(-8, 5, 16, 8);

    // 2. Pants (Blue Jeans)
    ctx.fillStyle = "#1976D2";
    ctx.fillRect(-11, 16, 10, 14); // Left leg
    ctx.fillRect(1, 16, 10, 14);  // Right leg

    // 3. Head
    ctx.fillStyle = "#5D4037"; // Skin
    ctx.beginPath();
    ctx.arc(0, -16, 13, 0, Math.PI * 2);
    ctx.fill();

    // Face
    ctx.fillStyle = "#FFF"; // Eyes
    ctx.beginPath();
    ctx.ellipse(4, -18, 3, 4, 0, 0, Math.PI*2);
    ctx.fill();
    ctx.fillStyle = "#000"; // Pupil
    ctx.beginPath();
    ctx.arc(5, -18, 1.5, 0, Math.PI*2);
    ctx.fill();
    
    // Mouth (Smile)
    ctx.strokeStyle = "#3E2723";
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(2, -12, 4, 0.2, Math.PI - 0.2);
    ctx.stroke();

    // 4. Hair (Afro - improved)
    ctx.fillStyle = "#1a1a1a";
    // Main circle
    ctx.beginPath();
    ctx.arc(0, -20, 14, 0, Math.PI*2);
    ctx.fill();
    // Puffs around
    for(let i=0; i<8; i++) {
        const angle = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(Math.cos(angle)*14, -20 + Math.sin(angle)*12, 6, 0, Math.PI*2);
        ctx.fill();
    }

    // 5. Arms (Animated)
    ctx.strokeStyle = "#5D4037"; // Skin
    ctx.lineWidth = 5;
    ctx.lineCap = "round";
    ctx.beginPath();
    
    if (p.vy < -1) { // Jumping (Arms Up)
        ctx.moveTo(-10, -5);
        ctx.lineTo(-22, -25);
        ctx.moveTo(10, -5);
        ctx.lineTo(22, -25);
    } else if (Math.abs(p.vx) > 0.1) { // Running (Swinging)
        const armSwing = Math.sin(p.frame * 0.3) * 15;
        ctx.moveTo(-10, -5);
        ctx.lineTo(-18, 10 + armSwing);
        ctx.moveTo(10, -5);
        ctx.lineTo(18, 10 - armSwing);
    } else { // Idle
        ctx.moveTo(-10, -5);
        ctx.lineTo(-18, 10);
        ctx.moveTo(10, -5);
        ctx.lineTo(18, 10);
    }
    ctx.stroke();

    ctx.restore();

    // --- Particles ---
    particlesRef.current.forEach(p => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      
      if (p.type === 'leaf') {
          ctx.rotate(p.life * 10);
          ctx.beginPath();
          ctx.ellipse(0, 0, p.size, p.size/2, 0, 0, Math.PI*2);
          ctx.fill();
      } else {
          ctx.beginPath();
          ctx.arc(0, 0, p.size, 0, Math.PI*2);
          ctx.fill();
      }
      ctx.restore();
    });

  }, [gameState]);

  // Main Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (gameState === GameState.MENU) {
        initGame(canvas);
    }

    const loop = () => {
      update(canvas);
      draw(canvas, ctx);
      requestRef.current = requestAnimationFrame(loop);
    };

    requestRef.current = requestAnimationFrame(loop);

    return () => cancelAnimationFrame(requestRef.current);
  }, [gameState, update, draw, initGame]);

  // Resize Handler
  useEffect(() => {
    const handleResize = () => {
      if (canvasRef.current) {
        canvasRef.current.width = window.innerWidth;
        canvasRef.current.height = window.innerHeight;
        if (gameState === GameState.MENU) {
            initGame(canvasRef.current);
        }
      }
    };
    window.addEventListener('resize', handleResize);
    handleResize();
    return () => window.removeEventListener('resize', handleResize);
  }, [gameState, initGame]);

  return <canvas ref={canvasRef} className="block touch-none w-full h-full" />;
};

export default GameCanvas;