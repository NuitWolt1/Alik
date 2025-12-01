import React, { useState, useEffect, useCallback } from 'react';
import GameCanvas from './components/GameCanvas';
import { GameState, GameSettings } from './types';
import { getJungleWisdom } from './services/gemini';
import { ArrowLeft, ArrowRight, ArrowUp, Banana as BananaIcon, RefreshCw, Play, Settings, X, Music, Wind } from 'lucide-react';

export default function App() {
  const [gameState, setGameState] = useState<GameState>(GameState.MENU);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [jungleMessage, setJungleMessage] = useState<string>("");
  const [isLoadingWisdom, setIsLoadingWisdom] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  
  // Settings State
  const [settings, setSettings] = useState<GameSettings>({
    particlesEnabled: true,
    soundEnabled: true
  });

  // Controls State
  const [controls, setControls] = useState({
    left: false,
    right: false,
    jump: false
  });

  // Keyboard listeners
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft': setControls(c => ({ ...c, left: true })); break;
        case 'ArrowRight': setControls(c => ({ ...c, right: true })); break;
        case 'Space':
        case 'ArrowUp': setControls(c => ({ ...c, jump: true })); break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      switch (e.code) {
        case 'ArrowLeft': setControls(c => ({ ...c, left: false })); break;
        case 'ArrowRight': setControls(c => ({ ...c, right: false })); break;
        case 'Space':
        case 'ArrowUp': setControls(c => ({ ...c, jump: false })); break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, []);

  const handleStartGame = () => {
    setGameState(GameState.PLAYING);
    setScore(0);
    setJungleMessage("");
  };

  const handleGameOver = useCallback(async () => {
    setGameState(GameState.GAME_OVER);
    if (score > highScore) {
      setHighScore(score);
    }

    setIsLoadingWisdom(true);
    const wisdom = await getJungleWisdom(score);
    setJungleMessage(wisdom);
    setIsLoadingWisdom(false);
  }, [score, highScore]);

  const toggleSettings = () => setShowSettings(!showSettings);

  return (
    <div className="relative w-full h-full bg-black overflow-hidden font-[Russo One]">
      {/* Game Layer */}
      <GameCanvas 
        gameState={gameState} 
        setScore={setScore} 
        onGameOver={handleGameOver}
        controlState={controls}
        settings={settings}
      />

      {/* HUD Layer */}
      {gameState === GameState.PLAYING && (
        <div className="absolute top-4 left-4 right-4 flex justify-between items-center text-white z-10 animate-in slide-in-from-top duration-500">
          <div className="flex items-center gap-3 bg-black/40 px-5 py-2 rounded-2xl backdrop-blur-md border border-yellow-500/30 shadow-lg">
            <div className="bg-yellow-400 p-1 rounded-full">
                <BananaIcon className="text-yellow-900 w-5 h-5 fill-yellow-900" />
            </div>
            <span className="text-3xl font-bold text-yellow-100 tracking-wider">{score}</span>
          </div>
        </div>
      )}

      {/* Touch Controls (Mobile) */}
      {gameState === GameState.PLAYING && (
        <div className="absolute bottom-6 left-0 right-0 flex justify-between px-6 z-20 select-none pointer-events-none">
          {/* Movement */}
          <div className="flex gap-4 pointer-events-auto">
            <button 
              className={`w-20 h-20 rounded-full flex items-center justify-center border-4 transition-all shadow-lg
                ${controls.left ? 'bg-white/40 border-white scale-95' : 'bg-white/10 border-white/20 backdrop-blur-sm'}`}
              onTouchStart={(e) => { e.preventDefault(); setControls(c => ({ ...c, left: true })); }}
              onTouchEnd={(e) => { e.preventDefault(); setControls(c => ({ ...c, left: false })); }}
              onMouseDown={() => setControls(c => ({ ...c, left: true }))}
              onMouseUp={() => setControls(c => ({ ...c, left: false }))}
            >
              <ArrowLeft className="w-10 h-10 text-white drop-shadow-md" />
            </button>
            <button 
              className={`w-20 h-20 rounded-full flex items-center justify-center border-4 transition-all shadow-lg
                ${controls.right ? 'bg-white/40 border-white scale-95' : 'bg-white/10 border-white/20 backdrop-blur-sm'}`}
              onTouchStart={(e) => { e.preventDefault(); setControls(c => ({ ...c, right: true })); }}
              onTouchEnd={(e) => { e.preventDefault(); setControls(c => ({ ...c, right: false })); }}
              onMouseDown={() => setControls(c => ({ ...c, right: true }))}
              onMouseUp={() => setControls(c => ({ ...c, right: false }))}
            >
              <ArrowRight className="w-10 h-10 text-white drop-shadow-md" />
            </button>
          </div>

          {/* Jump */}
          <button 
             className={`pointer-events-auto w-24 h-24 rounded-full flex items-center justify-center border-4 border-yellow-400/50 transition-all shadow-xl
              ${controls.jump ? 'bg-yellow-500/60 scale-95' : 'bg-yellow-500/20 backdrop-blur-sm'}`}
             onTouchStart={(e) => { e.preventDefault(); setControls(c => ({ ...c, jump: true })); }}
             onTouchEnd={(e) => { e.preventDefault(); setControls(c => ({ ...c, jump: false })); }}
             onMouseDown={() => setControls(c => ({ ...c, jump: true }))}
             onMouseUp={() => setControls(c => ({ ...c, jump: false }))}
          >
            <ArrowUp className="w-12 h-12 text-yellow-200 drop-shadow-md" />
          </button>
        </div>
      )}

      {/* Main Menu */}
      {gameState === GameState.MENU && !showSettings && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/40 backdrop-blur-sm z-30 animate-in fade-in duration-700">
          
          <div className="text-center p-8 max-w-md w-full">
            {/* Title Logo Effect */}
            <div className="relative mb-10">
               <h1 className="text-6xl md:text-7xl font-bold text-transparent bg-clip-text bg-gradient-to-b from-green-300 via-yellow-300 to-orange-500 drop-shadow-[0_5px_5px_rgba(0,0,0,0.8)] transform -rotate-2">
                 АЛИК
               </h1>
               <h2 className="text-3xl md:text-4xl text-white font-bold tracking-widest drop-shadow-lg transform rotate-1">
                 В ДЖУНГЛЯХ
               </h2>
            </div>

            <div className="flex flex-col gap-4 items-center">
                <button 
                  onClick={handleStartGame}
                  className="w-full max-w-xs group relative px-8 py-5 bg-gradient-to-r from-green-600 to-green-500 hover:from-green-500 hover:to-green-400 text-white text-2xl font-bold rounded-2xl shadow-[0_6px_0_rgb(20,83,45)] hover:shadow-[0_4px_0_rgb(20,83,45)] active:shadow-none active:translate-y-1 transition-all flex items-center justify-center gap-3"
                >
                  <Play className="w-8 h-8 fill-current" />
                  ИГРАТЬ
                </button>

                <button 
                  onClick={toggleSettings}
                  className="w-full max-w-xs px-8 py-3 bg-white/10 hover:bg-white/20 text-white/90 text-lg font-bold rounded-xl backdrop-blur-md border border-white/10 transition-all flex items-center justify-center gap-3"
                >
                  <Settings className="w-5 h-5" />
                  НАСТРОЙКИ
                </button>
            </div>

            {/* High Score Tag */}
            {highScore > 0 && (
                <div className="mt-8 bg-black/30 px-4 py-2 rounded-full inline-flex items-center gap-2 border border-yellow-500/20">
                    <span className="text-yellow-500">👑</span>
                    <span className="text-yellow-100">Рекорд: {highScore}</span>
                </div>
            )}
          </div>
        </div>
      )}

      {/* Settings Modal */}
      {showSettings && (
          <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-md animate-in zoom-in-95 duration-200">
              <div className="bg-[#1e2923] border-2 border-[#4a6b53] p-6 rounded-3xl w-80 shadow-2xl relative">
                  <button onClick={toggleSettings} className="absolute top-4 right-4 text-white/50 hover:text-white">
                      <X className="w-6 h-6" />
                  </button>
                  
                  <h2 className="text-2xl text-white text-center mb-8 border-b border-white/10 pb-4">НАСТРОЙКИ</h2>
                  
                  <div className="space-y-4">
                      <div className="flex justify-between items-center p-3 bg-black/20 rounded-xl">
                          <div className="flex items-center gap-3 text-green-100">
                              <Wind className="w-5 h-5" />
                              <span>Частицы</span>
                          </div>
                          <button 
                            onClick={() => setSettings(s => ({...s, particlesEnabled: !s.particlesEnabled}))}
                            className={`w-12 h-6 rounded-full relative transition-colors ${settings.particlesEnabled ? 'bg-green-500' : 'bg-gray-600'}`}
                          >
                              <div className={`absolute top-1 w-4 h-4 bg-white rounded-full transition-all ${settings.particlesEnabled ? 'left-7' : 'left-1'}`} />
                          </button>
                      </div>

                      <div className="flex justify-between items-center p-3 bg-black/20 rounded-xl opacity-50 cursor-not-allowed">
                          <div className="flex items-center gap-3 text-green-100">
                              <Music className="w-5 h-5" />
                              <span>Музыка</span>
                          </div>
                           <div className="text-xs text-yellow-500">Скоро</div>
                      </div>
                  </div>

                  <button 
                    onClick={toggleSettings}
                    className="mt-8 w-full py-3 bg-green-700 hover:bg-green-600 text-white rounded-xl font-bold shadow-[0_4px_0_rgb(20,60,30)] active:shadow-none active:translate-y-1"
                  >
                      ГОТОВО
                  </button>
              </div>
          </div>
      )}

      {/* Game Over Screen */}
      {gameState === GameState.GAME_OVER && (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-black/80 backdrop-blur-lg z-30 animate-in zoom-in-90 duration-300">
           <div className="relative text-center p-6 max-w-lg w-full bg-gradient-to-b from-green-900/50 to-black/50 border border-white/10 rounded-3xl shadow-2xl">
            <div className="absolute -top-12 left-1/2 transform -translate-x-1/2">
                <div className="bg-red-500 text-white px-6 py-2 rounded-full font-bold shadow-lg border-2 border-red-400 transform -rotate-2">
                    УПАЛ!
                </div>
            </div>

            <div className="mt-8 mb-6">
                 <div className="text-6xl font-bold text-yellow-400 drop-shadow-md mb-1">{score}</div>
                 <div className="text-white/50 text-sm uppercase tracking-widest">Собрано бананов</div>
            </div>
            
            {/* Gemini Wisdom Section */}
            <div className="min-h-[100px] mb-8 p-5 bg-white/5 rounded-2xl border border-white/10 flex items-center justify-center relative overflow-hidden">
               <div className="absolute top-0 left-0 w-1 h-full bg-green-500" />
              {isLoadingWisdom ? (
                 <div className="flex flex-col items-center gap-2">
                     <RefreshCw className="w-6 h-6 text-green-400 animate-spin" />
                     <p className="text-green-200/70 text-sm animate-pulse">Шаман звонит духам...</p>
                 </div>
              ) : (
                 <p className="text-lg text-yellow-100 italic leading-relaxed">"{jungleMessage}"</p>
              )}
            </div>

            <div className="flex flex-col gap-3">
              <button 
                onClick={handleStartGame}
                className="w-full py-4 bg-green-600 hover:bg-green-500 text-white text-xl font-bold rounded-xl shadow-[0_4px_0_rgb(20,83,45)] active:shadow-none active:translate-y-1 transition-all flex items-center justify-center gap-2"
              >
                <RefreshCw className="w-6 h-6" />
                ПРЫГАТЬ СНОВА
              </button>
              
              <button 
                onClick={() => setGameState(GameState.MENU)}
                className="w-full py-3 bg-transparent hover:bg-white/5 text-white/60 hover:text-white transition-colors rounded-lg font-bold"
              >
                В МЕНЮ
              </button>
            </div>
           </div>
        </div>
      )}
    </div>
  );
}