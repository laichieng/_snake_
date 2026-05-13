import React, { useEffect, useRef, useState, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Play, RotateCcw, Pause, Keyboard } from 'lucide-react';

// 遊戲常數
const GRID_SIZE = 20;
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const INITIAL_SPEED = 150;
const MIN_SPEED = 60;
const SPEED_INCREMENT = 2;

type Point = { x: number; y: number };
type Direction = 'UP' | 'DOWN' | 'LEFT' | 'RIGHT';
type GameStatus = 'START' | 'PLAYING' | 'PAUSED' | 'GAME_OVER';

export default function SnakeGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  
  // 遊戲狀態 (UI 展示用)
  const [status, setStatus] = useState<GameStatus>('START');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    const saved = localStorage.getItem('snake-high-score');
    return saved ? parseInt(saved, 10) : 0;
  });

  // 遊戲核心數據 (Ref 避免過度重繪與閉包問題)
  const snakeRef = useRef<Point[]>([
    { x: 10, y: 10 },
    { x: 9, y: 10 },
    { x: 8, y: 10 },
  ]);
  const foodRef = useRef<Point>({ x: 15, y: 15 });
  const directionRef = useRef<Direction>('RIGHT');
  const nextDirectionRef = useRef<Direction>('RIGHT');
  const lastTimeRef = useRef<number>(0);
  const speedRef = useRef<number>(INITIAL_SPEED);
  const gameLoopRef = useRef<number>(0);

  // 初始化食物
  const generateFood = useCallback(() => {
    const cols = CANVAS_WIDTH / GRID_SIZE;
    const rows = CANVAS_HEIGHT / GRID_SIZE;
    let newFood: Point;
    
    // 確保食物不會生在蛇身上
    while (true) {
      newFood = {
        x: Math.floor(Math.random() * cols),
        y: Math.floor(Math.random() * rows),
      };
      // eslint-disable-next-line no-loop-func
      const isOnSnake = snakeRef.current.some(p => p.x === newFood.x && p.y === newFood.y);
      if (!isOnSnake) break;
    }
    foodRef.current = newFood;
  }, []);

  // 重置遊戲
  const resetGame = () => {
    snakeRef.current = [
      { x: 10, y: 10 },
      { x: 9, y: 10 },
      { x: 8, y: 10 },
    ];
    directionRef.current = 'RIGHT';
    nextDirectionRef.current = 'RIGHT';
    speedRef.current = INITIAL_SPEED;
    setScore(0);
    generateFood();
    setStatus('PLAYING');
  };

  // 鍵盤控制
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case 'ArrowUp':
          if (directionRef.current !== 'DOWN') nextDirectionRef.current = 'UP';
          break;
        case 'ArrowDown':
          if (directionRef.current !== 'UP') nextDirectionRef.current = 'DOWN';
          break;
        case 'ArrowLeft':
          if (directionRef.current !== 'RIGHT') nextDirectionRef.current = 'LEFT';
          break;
        case 'ArrowRight':
          if (directionRef.current !== 'LEFT') nextDirectionRef.current = 'RIGHT';
          break;
        case ' ': // 空白鍵暫停
          if (status === 'PLAYING') setStatus('PAUSED');
          else if (status === 'PAUSED') setStatus('PLAYING');
          else if (status === 'START' || status === 'GAME_OVER') resetGame();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [status]);

  // 繪製遊戲畫面
  const draw = (ctx: CanvasRenderingContext2D) => {
    // 清除畫布
    ctx.fillStyle = '#000';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // 繪製網格
    ctx.strokeStyle = 'rgba(51, 65, 85, 0.15)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= CANVAS_WIDTH; x += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, CANVAS_HEIGHT);
      ctx.stroke();
    }
    for (let y = 0; y <= CANVAS_HEIGHT; y += GRID_SIZE) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(CANVAS_WIDTH, y);
      ctx.stroke();
    }

    // 繪製食物 (發光的圓球)
    const foodX = foodRef.current.x * GRID_SIZE + GRID_SIZE / 2;
    const foodY = foodRef.current.y * GRID_SIZE + GRID_SIZE / 2;
    
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#ef4444';
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(foodX, foodY, GRID_SIZE / 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // 繪製蛇
    snakeRef.current.forEach((segment, index) => {
      const isHead = index === 0;
      
      if (isHead) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#10b981';
      }
      
      ctx.fillStyle = isHead ? '#10b981' : '#059669';
      
      const size = isHead ? GRID_SIZE - 2 : GRID_SIZE - 4;
      const offset = (GRID_SIZE - size) / 2;
      
      // 繪製圓角矩形感 (簡化版)
      ctx.fillRect(
        segment.x * GRID_SIZE + offset,
        segment.y * GRID_SIZE + offset,
        size,
        size
      );
      
      if (isHead) {
        ctx.shadowBlur = 0;
        // 眼睛
        ctx.fillStyle = '#000';
        const eyeOffset = 6;
        if (directionRef.current === 'RIGHT' || directionRef.current === 'LEFT') {
          ctx.fillRect(segment.x * GRID_SIZE + 10, segment.y * GRID_SIZE + 5, 2, 2);
          ctx.fillRect(segment.x * GRID_SIZE + 10, segment.y * GRID_SIZE + 13, 2, 2);
        } else {
          ctx.fillRect(segment.x * GRID_SIZE + 5, segment.y * GRID_SIZE + 10, 2, 2);
          ctx.fillRect(segment.x * GRID_SIZE + 13, segment.y * GRID_SIZE + 10, 2, 2);
        }
      }
    });
  };

  // 更新遊戲邏輯
  const update = () => {
    directionRef.current = nextDirectionRef.current;
    const head = { ...snakeRef.current[0] };

    switch (directionRef.current) {
      case 'UP': head.y -= 1; break;
      case 'DOWN': head.y += 1; break;
      case 'LEFT': head.x -= 1; break;
      case 'RIGHT': head.x += 1; break;
    }

    // 碰撞牆壁
    const cols = CANVAS_WIDTH / GRID_SIZE;
    const rows = CANVAS_HEIGHT / GRID_SIZE;
    if (head.x < 0 || head.x >= cols || head.y < 0 || head.y >= rows) {
      gameOver();
      return;
    }

    // 碰撞自己
    if (snakeRef.current.some(p => p.x === head.x && p.y === head.y)) {
      gameOver();
      return;
    }

    const newSnake = [head, ...snakeRef.current];

    // 吃到食物
    if (head.x === foodRef.current.x && head.y === foodRef.current.y) {
      setScore(s => {
        const newScore = s + 10;
        if (newScore > highScore) {
          setHighScore(newScore);
          localStorage.setItem('snake-high-score', newScore.toString());
        }
        return newScore;
      });
      generateFood();
      // 加速
      speedRef.current = Math.max(MIN_SPEED, speedRef.current - SPEED_INCREMENT);
    } else {
      newSnake.pop(); // 沒吃到就移除尾巴
    }

    snakeRef.current = newSnake;
  };

  const gameOver = () => {
    setStatus('GAME_OVER');
  };

  // 遊戲循環
  const loop = useCallback((time: number) => {
    if (status === 'PLAYING') {
      const deltaTime = time - lastTimeRef.current;
      if (deltaTime > speedRef.current) {
        update();
        lastTimeRef.current = time;
      }
    }

    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (ctx) {
      draw(ctx);
    }

    gameLoopRef.current = requestAnimationFrame(loop);
  }, [status, generateFood]);

  useEffect(() => {
    gameLoopRef.current = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(gameLoopRef.current);
  }, [loop]);

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-game-bg">
      {/* Header */}
      <header className="h-[80px] bg-game-sidebar border-b border-game-border flex items-center justify-between px-10 shadow-lg z-20">
        <div className="flex flex-col">
          <h1 className="text-2xl font-bold tracking-tight m-0">
            NEON<span className="text-game-snake">SNAKE</span> <span className="text-xs text-game-muted font-normal ml-2">v1.2</span>
          </h1>
          <p className="text-[10px] text-game-muted uppercase tracking-widest font-semibold">
            專業級 React + Canvas 貪食蛇實作方案
          </p>
        </div>
        
        <div className="flex items-center gap-6">
          <div className="flex items-center gap-3">
            <div className={`w-2.5 h-2.5 rounded-full ${status === 'PLAYING' ? 'bg-game-snake animate-pulse' : 'bg-game-muted'} shadow-[0_0_8px_currentColor]`} />
            <span className="text-xs text-slate-400 font-medium">系統{status === 'PLAYING' ? '運作中' : '候命中'}</span>
          </div>
          
          <div className="flex gap-2">
            <button 
              onClick={() => setStatus(s => s === 'PLAYING' ? 'PAUSED' : 'PLAYING')}
              disabled={status === 'START' || status === 'GAME_OVER'}
              className="p-2.5 bg-slate-700/50 hover:bg-slate-700 border border-game-border rounded-lg transition-all disabled:opacity-30 disabled:cursor-not-allowed"
            >
              {status === 'PAUSED' ? <Play size={16} fill="currentColor" /> : <Pause size={16} fill="currentColor" />}
            </button>
            <button 
              onClick={resetGame}
              className="p-2.5 bg-slate-700/50 hover:bg-slate-700 border border-game-border rounded-lg transition-all"
            >
              <RotateCcw size={16} />
            </button>
          </div>
        </div>
      </header>

      <div className="flex flex-1 overflow-hidden">
        {/* Sidebar */}
        <aside className="w-[260px] bg-game-sidebar border-r border-game-border p-8 flex flex-col gap-6 shadow-xl z-10 overflow-y-auto">
          <div className="stat-card">
            <div className="stat-label">目前分數</div>
            <div className="stat-value text-game-snake">{score.toString().padStart(4, '0')}</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">最高紀錄</div>
            <div className="stat-value text-game-accent">{highScore.toString().padStart(4, '0')}</div>
          </div>
          
          <div className="stat-card">
            <div className="stat-label">蛇身尺寸</div>
            <div className="stat-value text-amber-500">{snakeRef.current.length}</div>
          </div>

          <div className="mt-auto space-y-4">
            <div className="text-xs text-game-muted leading-relaxed">
              <p className="flex items-center gap-2 mb-2">
                <span className="w-1.5 h-1.5 bg-game-food rounded-full" />
                使用方向鍵控制方向
              </p>
              <p className="flex items-center gap-2 mb-2">
                <span className="w-1.5 h-1.5 bg-game-accent rounded-full" />
                空白鍵暫停或開始
              </p>
              <p className="flex items-center gap-2">
                <span className="w-1.5 h-1.5 bg-game-snake rounded-full" />
                吃到紅點可獲得分數
              </p>
            </div>
          </div>
        </aside>

        {/* Game Area */}
        <main className="flex-1 bg-black relative flex items-center justify-center overflow-hidden">
          <div className="relative pixel-border rounded-sm overflow-hidden bg-[#000]">
            <canvas
              ref={canvasRef}
              width={CANVAS_WIDTH}
              height={CANVAS_HEIGHT}
              className="block"
              style={{ imageRendering: 'pixelated' }}
            />

            {/* Overlays */}
            <AnimatePresence>
              {status !== 'PLAYING' && (
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 bg-slate-950/90 flex flex-col items-center justify-center z-30 backdrop-blur-md"
                >
                  {status === 'START' && (
                    <motion.div 
                      key="start"
                      initial={{ scale: 0.9, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      className="text-center"
                    >
                      <h2 className="text-6xl font-game text-game-snake mb-2 tracking-tighter drop-shadow-[0_0_15px_rgba(16,185,129,0.5)]">SNAKE</h2>
                      <p className="text-slate-400 font-mono text-sm tracking-[0.3em] mb-12">LEGACY EDITION</p>
                      <button
                        onClick={resetGame}
                        className="px-10 py-5 bg-game-snake text-slate-900 font-bold rounded-xl hover:scale-105 active:scale-95 transition-all shadow-xl shadow-game-snake/20"
                      >
                        開始挑戰
                      </button>
                    </motion.div>
                  )}

                  {status === 'PAUSED' && (
                    <div key="paused" className="text-center">
                      <h2 className="text-5xl font-bold text-game-accent mb-12 tracking-tight">遊戲暫停</h2>
                      <button
                        onClick={() => setStatus('PLAYING')}
                        className="px-12 py-5 bg-game-accent text-white font-bold rounded-xl hover:bg-blue-600 transition-all shadow-lg"
                      >
                        繼續遊戲
                      </button>
                    </div>
                  )}

                  {status === 'GAME_OVER' && (
                    <motion.div 
                      key="over"
                      initial={{ y: 20, opacity: 0 }}
                      animate={{ y: 0, opacity: 1 }}
                      className="text-center"
                    >
                      <h2 className="text-6xl font-bold text-game-food mb-4 tracking-tighter">遊戲結束</h2>
                      <div className="bg-slate-900/50 p-6 rounded-2xl border border-white/5 mb-10">
                        <p className="text-slate-400 text-sm uppercase tracking-widest mb-1">最終得分</p>
                        <p className="text-4xl font-mono font-bold text-white">{score}</p>
                      </div>
                      <button
                        onClick={resetGame}
                        className="px-12 py-5 bg-game-food text-white font-bold rounded-xl hover:bg-red-600 transition-all shadow-xl shadow-game-food/20 flex items-center gap-3 mx-auto"
                      >
                        <RotateCcw size={20} />
                        重新遊戲
                      </button>
                    </motion.div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </main>
      </div>
    </div>
  );
}
