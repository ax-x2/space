import React, { useEffect, useRef } from 'react';
import { TimerElement } from '../../types';
import { useStore } from '../../store/useStore';
import ElementWrapper from './ElementWrapper';
import { Play, Pause, RotateCcw, Volume2, VolumeX } from 'lucide-react';

interface Props {
  key?: React.Key;
  element: TimerElement;
  boardId: string;
  scale: number;
}

export default function TimerElementComponent({ element, boardId, scale }: Props) {
  const { updateElement } = useStore();
  const timerRef = useRef<NodeJS.Timeout | null>(null);

  const playSound = () => {
    if (element.volume === 0) return;
    try {
      const ctx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.value = element.volume;

      if (element.sound === 'beep') {
        osc.type = 'sine';
        osc.frequency.setValueAtTime(800, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.2);
      } else if (element.sound === 'buzz') {
        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(150, ctx.currentTime);
        osc.start();
        osc.stop(ctx.currentTime + 0.5);
      } else {
        // chime
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1200, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(300, ctx.currentTime + 1);
        osc.start();
        osc.stop(ctx.currentTime + 1);
      }
    } catch (e) {
      console.error('Audio playback failed', e);
    }
  };

  useEffect(() => {
    if (element.isRunning && element.timeLeft > 0) {
      timerRef.current = setInterval(() => {
        updateElement(boardId, element.id, { timeLeft: element.timeLeft - 1 });
      }, 1000);
    } else if (element.isRunning && element.timeLeft === 0) {
      updateElement(boardId, element.id, { isRunning: false, endedAt: Date.now() });
      playSound();
    }

    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
    };
  }, [element.isRunning, element.timeLeft, boardId, element.id]);

  const toggleTimer = () => {
    if (element.timeLeft === 0) {
      updateElement(boardId, element.id, { timeLeft: element.duration, isRunning: true, startedAt: Date.now(), endedAt: undefined });
    } else {
      updateElement(boardId, element.id, { 
        isRunning: !element.isRunning,
        startedAt: !element.isRunning ? (element.startedAt || Date.now()) : element.startedAt
      });
    }
  };

  const resetTimer = () => {
    updateElement(boardId, element.id, { timeLeft: element.duration, isRunning: false, startedAt: undefined, endedAt: undefined });
  };

  const formatTime = (seconds: number) => {
    const m = Math.floor(seconds / 60);
    const s = seconds % 60;
    return `${m.toString().padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
  };

  const [inputValue, setInputValue] = React.useState(formatTime(element.duration));

  useEffect(() => {
    if (!element.isRunning) {
      setInputValue(formatTime(element.duration));
    }
  }, [element.duration, element.isRunning]);

  const handleTimeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  };

  const handleTimeBlur = () => {
    const [m, s] = inputValue.split(':').map(Number);
    if (!isNaN(m) && !isNaN(s)) {
      const newDuration = m * 60 + s;
      updateElement(boardId, element.id, { duration: newDuration, timeLeft: newDuration, isRunning: false, startedAt: undefined, endedAt: undefined });
    } else {
      setInputValue(formatTime(element.duration));
    }
  };

  const formatDateTime = (timestamp: number) => {
    return new Date(timestamp).toLocaleTimeString([], {
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  };

  return (
    <ElementWrapper element={element} boardId={boardId} scale={scale}>
      <div className="flex flex-col h-full p-4" onPointerDown={(e) => e.stopPropagation()}>
        <div className="flex-1 flex flex-col items-center justify-center">
          {element.timeLeft === 0 && element.endedAt ? (
            <div className="flex flex-col items-center justify-center animate-pulse">
              <div className="font-bold text-red-500 mb-2" style={{ fontSize: '2em' }}>Time's Up!</div>
              <div className="text-xs opacity-70" style={{ color: 'var(--element-text)' }}>
                {element.startedAt && `Started: ${formatDateTime(element.startedAt)}`}
              </div>
              <div className="text-xs opacity-70" style={{ color: 'var(--element-text)' }}>
                Ended: {formatDateTime(element.endedAt)}
              </div>
            </div>
          ) : element.isRunning ? (
            <div className="font-mono font-bold tracking-tight" style={{ color: 'var(--element-text)', fontSize: '3em' }}>
              {formatTime(element.timeLeft)}
            </div>
          ) : (
            <input
              type="text"
              value={inputValue}
              onChange={handleTimeChange}
              onBlur={handleTimeBlur}
              placeholder="MM:SS"
              className="font-mono font-bold tracking-tight bg-transparent border-none focus:outline-none text-center w-full"
              style={{ color: 'var(--element-text)', fontSize: '3em' }}
            />
          )}
        </div>
        
        <div className="flex items-center justify-between mt-4">
          <div className="flex gap-2">
            <button
              onClick={toggleTimer}
              className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
              style={{ color: 'var(--element-text)' }}
            >
              {element.isRunning ? <Pause className="w-5 h-5" /> : <Play className="w-5 h-5" />}
            </button>
            <button
              onClick={resetTimer}
              className="p-2 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
              style={{ color: 'var(--element-text)' }}
            >
              <RotateCcw className="w-5 h-5" />
            </button>
          </div>
          
          <div className="flex items-center gap-2">
            <select
              value={element.sound}
              onChange={(e) => updateElement(boardId, element.id, { sound: e.target.value as any })}
              className="text-xs bg-transparent border-none focus:outline-none appearance-none cursor-pointer hover:bg-black/5 dark:hover:bg-white/5 rounded px-1 [&>option]:bg-white dark:[&>option]:bg-neutral-800 dark:[&>option]:text-neutral-200"
              style={{ color: 'var(--element-text)' }}
            >
              <option value="beep">Beep</option>
              <option value="buzz">Buzz</option>
              <option value="chime">Chime</option>
            </select>
            <button
              onClick={() => updateElement(boardId, element.id, { volume: element.volume === 0 ? 0.5 : 0 })}
              className="p-1.5 rounded-full hover:bg-black/10 dark:hover:bg-white/10 transition-colors"
              style={{ color: 'var(--element-text)' }}
            >
              {element.volume === 0 ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>
    </ElementWrapper>
  );
}
