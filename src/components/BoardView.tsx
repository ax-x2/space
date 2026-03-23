import React, { useState, useEffect } from 'react';
import { useStore } from '../store/useStore';
import Canvas from './Canvas';
import Toolbar from './Toolbar';
import ElementsOverview from './ElementsOverview';
import { ArrowLeft, Maximize, Minimize, Sidebar, Clock as ClockIcon, Settings } from 'lucide-react';

function DigitalClock({ showSeconds }: { showSeconds: boolean }) {
  const [time, setTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <div className="bg-white/90 dark:bg-neutral-800/90 backdrop-blur-sm px-4 py-2 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-700 flex flex-col items-end pointer-events-auto">
      <div className="text-lg font-semibold text-neutral-800 dark:text-neutral-200 tabular-nums">
        {time.toLocaleTimeString(undefined, {
          hour: '2-digit',
          minute: '2-digit',
          second: showSeconds ? '2-digit' : undefined,
        })}
      </div>
      <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400">
        {time.toLocaleDateString(undefined, {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        })}
      </div>
    </div>
  );
}

export default function BoardView() {
  const { currentBoardId, boards, setCurrentBoardId, showClock, showSeconds, toggleClock, toggleSeconds } = useStore();
  const board = boards.find((b) => b.id === currentBoardId);
  const [tool, setTool] = useState('select'); // select, pan, text, todo, image, link, draw
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showOverview, setShowOverview] = useState(true);
  const [showSettings, setShowSettings] = useState(false);

  if (!board) {
    return <div>Board not found</div>;
  }

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(err => {
        console.error(`Error attempting to enable full-screen mode: ${err.message} (${err.name})`);
      });
    } else {
      if (document.exitFullscreen) {
        document.exitFullscreen().then(() => setIsFullscreen(false));
      }
    }
  };

  React.useEffect(() => {
    const handleFullscreenChange = () => {
      setIsFullscreen(!!document.fullscreenElement);
    };
    document.addEventListener('fullscreenchange', handleFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', handleFullscreenChange);
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden flex flex-col">
      {/* Top Header */}
      <div className="absolute top-4 left-4 z-50 flex items-center gap-4">
        <button
          onClick={() => setCurrentBoardId(null)}
          className="p-2 bg-white dark:bg-neutral-800 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
          title="Back to Dashboard"
        >
          <ArrowLeft className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />
        </button>
        <div className="bg-white dark:bg-neutral-800 px-4 py-2 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-700 font-medium text-neutral-800 dark:text-neutral-200">
          {board.name}
        </div>
        <button
          onClick={() => setShowOverview(!showOverview)}
          className={`p-2 rounded-xl shadow-sm border transition-colors ${showOverview ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400' : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-700'}`}
          title={showOverview ? "Hide Elements Overview" : "Show Elements Overview"}
        >
          <Sidebar className="w-5 h-5" />
        </button>
      </div>

      {/* Top Right Controls */}
      <div className="absolute top-4 right-4 z-50 flex items-start gap-4 pointer-events-none">
        {showClock && <DigitalClock showSeconds={showSeconds} />}
        
        <div className="flex items-center gap-2 pointer-events-auto">
          <div className="relative">
            <button
              onClick={() => setShowSettings(!showSettings)}
              className={`p-2 rounded-xl shadow-sm border transition-colors ${showSettings ? 'bg-indigo-50 dark:bg-indigo-900/30 border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400' : 'bg-white dark:bg-neutral-800 border-neutral-200 dark:border-neutral-700 text-neutral-600 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-700'}`}
              title="Settings"
            >
              <Settings className="w-5 h-5" />
            </button>

            {showSettings && (
              <div className="absolute top-full right-0 mt-2 w-48 bg-white dark:bg-neutral-800 rounded-xl shadow-lg border border-neutral-200 dark:border-neutral-700 py-2 overflow-hidden">
                <button
                  onClick={toggleClock}
                  className="w-full px-4 py-2 text-left text-sm text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700 flex items-center justify-between"
                >
                  Show Clock
                  <div className={`w-8 h-4 rounded-full transition-colors relative ${showClock ? 'bg-indigo-500' : 'bg-neutral-200 dark:bg-neutral-600'}`}>
                    <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${showClock ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                </button>
                <button
                  onClick={toggleSeconds}
                  disabled={!showClock}
                  className={`w-full px-4 py-2 text-left text-sm flex items-center justify-between ${!showClock ? 'text-neutral-400 dark:text-neutral-600 cursor-not-allowed' : 'text-neutral-700 dark:text-neutral-300 hover:bg-neutral-50 dark:hover:bg-neutral-700'}`}
                >
                  Show Seconds
                  <div className={`w-8 h-4 rounded-full transition-colors relative ${showSeconds && showClock ? 'bg-indigo-500' : 'bg-neutral-200 dark:bg-neutral-600'}`}>
                    <div className={`absolute top-0.5 left-0.5 w-3 h-3 rounded-full bg-white transition-transform ${showSeconds && showClock ? 'translate-x-4' : 'translate-x-0'}`} />
                  </div>
                </button>
              </div>
            )}
          </div>

          <button
            onClick={toggleFullscreen}
            className="p-2 bg-white dark:bg-neutral-800 rounded-xl shadow-sm border border-neutral-200 dark:border-neutral-700 hover:bg-neutral-50 dark:hover:bg-neutral-700 transition-colors"
            title={isFullscreen ? "Exit Fullscreen" : "Enter Fullscreen"}
          >
            {isFullscreen ? <Minimize className="w-5 h-5 text-neutral-600 dark:text-neutral-400" /> : <Maximize className="w-5 h-5 text-neutral-600 dark:text-neutral-400" />}
          </button>
        </div>
      </div>

      {/* Toolbar */}
      <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50">
        <Toolbar tool={tool} setTool={setTool} boardId={board.id} />
      </div>

      {/* Elements Overview Sidebar */}
      {showOverview && (
        <div className="absolute left-4 top-24 bottom-4 z-40 pointer-events-none">
          <ElementsOverview board={board} />
        </div>
      )}

      {/* Infinite Canvas */}
      <div className="flex-1 w-full h-full">
        <Canvas board={board} tool={tool} setTool={setTool} />
      </div>
    </div>
  );
}
