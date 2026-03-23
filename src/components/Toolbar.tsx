import React from 'react';
import { MousePointer2, Hand, Type, CheckSquare, Image as ImageIcon, Link2, PenTool, Eraser, Layers, Timer, Undo2, Redo2, Square, Circle, Minus, ArrowRight, Trash2 } from 'lucide-react';
import { clsx } from 'clsx';
import { useStore } from '../store/useStore';
import { ShapeType } from '../types';

interface ToolbarProps {
  tool: string;
  setTool: (tool: string) => void;
  boardId: string;
}

export default function Toolbar({ tool, setTool, boardId }: ToolbarProps) {
  const { 
    selectedElementIds, createGroup, 
    undoHistory, redoHistory, undo, redo,
    drawColor, drawSize, drawShape, setDrawColor, setDrawSize, setDrawShape,
    boards, selectedStrokeId, updateStroke, deleteStroke
  } = useStore();
  const board = boards.find((item) => item.id === boardId);
  const selectedStroke = board?.strokes.find((stroke) => stroke.id === selectedStrokeId) || null;

  const canUndo = (undoHistory[boardId] || []).length > 0;
  const canRedo = (redoHistory[boardId] || []).length > 0;

  const tools = [
    { id: 'select', icon: MousePointer2, label: 'Select (V)' },
    { id: 'pan', icon: Hand, label: 'Pan (H)' },
    { id: 'text', icon: Type, label: 'Text (T)' },
    { id: 'todo', icon: CheckSquare, label: 'To-Do List (L)' },
    { id: 'image', icon: ImageIcon, label: 'Image (I)' },
    { id: 'link', icon: Link2, label: 'Link (K)' },
    { id: 'timer', icon: Timer, label: 'Timer (M)' },
    { id: 'draw', icon: PenTool, label: 'Draw (D)' },
    { id: 'eraser', icon: Eraser, label: 'Eraser (E)' },
  ];

  React.useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) {
        return;
      }
      switch (e.key.toLowerCase()) {
        case 'v': setTool('select'); break;
        case 'h': setTool('pan'); break;
        case 't': setTool('text'); break;
        case 'l': setTool('todo'); break;
        case 'i': setTool('image'); break;
        case 'k': setTool('link'); break;
        case 'm': setTool('timer'); break;
        case 'd': setTool('draw'); break;
        case 'e': setTool('eraser'); break;
        case 'z':
          if (e.ctrlKey || e.metaKey) {
            if (e.shiftKey) {
              redo(boardId);
            } else {
              undo(boardId);
            }
          }
          break;
        case 'y':
          if (e.ctrlKey || e.metaKey) {
            redo(boardId);
          }
          break;
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [setTool]);

  const handleRectangleSelect = () => {
    setTool('group');
  };

  const handleGroupElements = () => {
    if (selectedElementIds.length > 1) {
      createGroup(boardId, 'New Group', selectedElementIds);
      setTool('select');
    }
  };

  const handleColorSelect = (color: string) => {
    setDrawColor(color);
    if (selectedStroke) {
      updateStroke(boardId, selectedStroke.id, { color });
    }
  };

  return (
    <div className="flex flex-col items-center gap-2">
      <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-md border border-neutral-200 dark:border-neutral-700 p-1.5 flex gap-1 items-center">
        <button
          onClick={() => undo(boardId)}
          disabled={!canUndo}
          className={clsx(
            "p-2 rounded-xl transition-all flex items-center justify-center relative group",
            !canUndo ? "text-neutral-300 dark:text-neutral-600 cursor-not-allowed" : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-700 hover:text-neutral-800 dark:hover:text-neutral-200"
          )}
          title="Undo (Ctrl+Z)"
        >
          <Undo2 className="w-5 h-5" />
        </button>
        <button
          onClick={() => redo(boardId)}
          disabled={!canRedo}
          className={clsx(
            "p-2 rounded-xl transition-all flex items-center justify-center relative group",
            !canRedo ? "text-neutral-300 dark:text-neutral-600 cursor-not-allowed" : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-700 hover:text-neutral-800 dark:hover:text-neutral-200"
          )}
          title="Redo (Ctrl+Y)"
        >
          <Redo2 className="w-5 h-5" />
        </button>
        <div className="w-px h-6 bg-neutral-200 dark:bg-neutral-700 mx-1" />

        {tools.map((t) => {
        const Icon = t.icon;
        const isActive = tool === t.id;
        return (
          <button
            key={t.id}
            onClick={() => setTool(t.id)}
            title={t.label}
            className={clsx(
              'p-2 rounded-xl transition-all flex items-center justify-center relative group',
              isActive
                ? 'bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400'
                : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-700 hover:text-neutral-800 dark:hover:text-neutral-200'
            )}
          >
            <Icon className="w-5 h-5" />
            
            {/* Tooltip */}
            <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-neutral-800 dark:bg-neutral-700 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity">
              {t.label}
            </div>
          </button>
        );
      })}

      {/* Rectangle Select */}
      <div className="w-px h-6 bg-neutral-200 dark:bg-neutral-700 mx-1" />
      <button
        onClick={handleRectangleSelect}
        className={clsx(
          "p-2 rounded-xl transition-all flex items-center justify-center relative group",
          tool === 'group' ? "bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-400" : "text-neutral-500 dark:text-neutral-400 hover:bg-neutral-100 dark:hover:bg-neutral-700 hover:text-neutral-800 dark:hover:text-neutral-200"
        )}
      >
        <Square className="w-5 h-5" strokeDasharray="4 4" />
        <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-neutral-800 dark:bg-neutral-700 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity">
          Rectangle Select
        </div>
      </button>

      {/* Group Elements (only visible when multiple selected) */}
      {selectedElementIds.length > 1 && (
        <button
          onClick={handleGroupElements}
          className="p-2 rounded-xl transition-all flex items-center justify-center relative group text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30 hover:bg-indigo-100 dark:hover:bg-indigo-900/50"
        >
          <Layers className="w-5 h-5" />
          <div className="absolute top-full mt-2 left-1/2 -translate-x-1/2 bg-neutral-800 dark:bg-neutral-700 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 pointer-events-none whitespace-nowrap transition-opacity">
            Group Elements
          </div>
        </button>
      )}
      </div>

      {tool === 'draw' && (
        <div className="bg-white dark:bg-neutral-800 rounded-xl shadow-md border border-neutral-200 dark:border-neutral-700 p-1.5 flex gap-2 items-center">
          {/* Colors */}
          <div className="flex gap-1 border-r border-neutral-200 dark:border-neutral-700 pr-2">
            {['#000000', '#ef4444', '#3b82f6', '#22c55e', '#eab308'].map(color => (
              <button
                key={color}
                onClick={() => setDrawColor(color)}
                className={`w-6 h-6 rounded-full border-2 ${drawColor === color ? 'border-indigo-500 dark:border-indigo-400 scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          
          {/* Sizes */}
          <div className="flex gap-1 border-r border-neutral-200 dark:border-neutral-700 pr-2">
            {[2, 4, 8].map(size => (
              <button
                key={size}
                onClick={() => setDrawSize(size)}
                className={`w-8 h-8 rounded-lg flex items-center justify-center ${drawSize === size ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-700'}`}
              >
                <div className="bg-current rounded-full" style={{ width: size, height: size }} />
              </button>
            ))}
          </div>

          {/* Shapes */}
          <div className="flex gap-1">
            {(['freehand', 'line', 'arrow', 'rectangle', 'circle'] as ShapeType[]).map(shape => (
              <button
                key={shape}
                onClick={() => setDrawShape(shape)}
                className={`p-1.5 rounded-lg ${drawShape === shape ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400' : 'text-neutral-500 dark:text-neutral-400 hover:bg-neutral-50 dark:hover:bg-neutral-700'}`}
                title={shape.charAt(0).toUpperCase() + shape.slice(1)}
              >
                {shape === 'freehand' && <PenTool className="w-4 h-4" />}
                {shape === 'line' && <Minus className="w-4 h-4" />}
                {shape === 'arrow' && <ArrowRight className="w-4 h-4" />}
                {shape === 'rectangle' && <Square className="w-4 h-4" />}
                {shape === 'circle' && <Circle className="w-4 h-4" />}
              </button>
            ))}
          </div>
        </div>
      )}

      {selectedStroke && (
        <div className="bg-white dark:bg-neutral-800 rounded-xl shadow-md border border-neutral-200 dark:border-neutral-700 p-1.5 flex gap-2 items-center">
          <span className="text-xs font-medium text-neutral-500 dark:text-neutral-400 px-1">
            Stroke
          </span>
          <div className="flex gap-1 border-l border-neutral-200 dark:border-neutral-700 pl-2">
            {['#000000', '#ef4444', '#3b82f6', '#22c55e', '#eab308'].map((color) => (
              <button
                key={color}
                onClick={() => handleColorSelect(color)}
                className={`w-6 h-6 rounded-full border-2 ${selectedStroke.color === color ? 'border-indigo-500 dark:border-indigo-400 scale-110' : 'border-transparent'}`}
                style={{ backgroundColor: color }}
              />
            ))}
          </div>
          <button
            onClick={() => deleteStroke(boardId, selectedStroke.id)}
            className="p-2 rounded-lg text-neutral-500 dark:text-neutral-400 hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/30"
            title="Delete Stroke"
          >
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      )}
    </div>
  );
}
