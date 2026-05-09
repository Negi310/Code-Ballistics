import React, { useState } from 'react';
import GameCanvas from './components/GameCanvas';
import CodeEditor from './components/CodeEditor';

function App() {
  const [code, setCode] = useState<string>('// Bullet Logic Loop\n// Available APIs: setVelocity(vx, vy), getEnemyX()\n\nvar ex = getEnemyX();\n// basic homing\nsetVelocity((ex - 400) * 0.05, -5);\n');
  const [isEditing, setIsEditing] = useState<boolean>(true);

  const handleStartGame = () => {
    setIsEditing(false);
  };

  return (
    <div className="relative w-full h-screen bg-black overflow-hidden flex font-sans">
      {/* Game Canvas always rendered in background */}
      <GameCanvas playerCode={code} isRunning={!isEditing} />

      {/* Code Editor Overlay */}
      {isEditing && (
        <div className="absolute inset-0 z-10 flex flex-col items-center justify-center bg-black/80 backdrop-blur-sm">
          <div className="w-full max-w-4xl p-6 bg-gray-900 rounded-xl shadow-2xl border border-gray-700">
            <h1 className="text-3xl font-bold text-white mb-4 text-center tracking-widest text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-emerald-400">
              CODE: Ballistics
            </h1>
            <p className="text-gray-400 mb-4 text-center">
              Write your bullet logic. Complexity increases charge time.
            </p>
            <div className="h-96 w-full rounded overflow-hidden border border-gray-800">
              <CodeEditor code={code} onChange={setCode} />
            </div>
            <div className="mt-6 flex justify-center">
              <button
                onClick={handleStartGame}
                className="px-8 py-3 bg-emerald-600 hover:bg-emerald-500 text-white font-bold rounded shadow-[0_0_15px_rgba(16,185,129,0.5)] transition-all hover:scale-105"
              >
                INITIALIZE BATTLE
              </button>
            </div>
          </div>
        </div>
      )}
      
      {/* Back to Editor Button (for testing) */}
      {!isEditing && (
        <button
          onClick={() => setIsEditing(true)}
          className="absolute top-4 left-4 z-20 px-4 py-2 bg-gray-800 text-white rounded opacity-50 hover:opacity-100 transition-opacity"
        >
          &lt; Edit Code
        </button>
      )}
    </div>
  );
}

export default App;
