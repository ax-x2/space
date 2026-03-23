import React, { useState, useRef } from 'react';
import { useStore } from '../../store/useStore';
import { CanvasElement } from '../../types';
import { GripHorizontal, Trash2, Palette, Type as TypeIcon, MessageSquare } from 'lucide-react';
import { COLOR_SCHEMES } from '../../constants';

const PREDEFINED_COLORS = Object.values(COLOR_SCHEMES).map(s => s.bg);

function getContrastColor(hexColor: string) {
  // If it's not a valid hex, return dark text
  if (!/^#([0-9A-F]{3}){1,2}$/i.test(hexColor)) return '#171717';
  
  let r = 0, g = 0, b = 0;
  if (hexColor.length === 4) {
    r = parseInt(hexColor[1] + hexColor[1], 16);
    g = parseInt(hexColor[2] + hexColor[2], 16);
    b = parseInt(hexColor[3] + hexColor[3], 16);
  } else if (hexColor.length === 7) {
    r = parseInt(hexColor.substring(1, 3), 16);
    g = parseInt(hexColor.substring(3, 5), 16);
    b = parseInt(hexColor.substring(5, 7), 16);
  }
  
  // Calculate relative luminance
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance > 0.5 ? '#171717' : '#ffffff';
}

interface ElementWrapperProps {
  element: CanvasElement;
  boardId: string;
  scale: number;
  children: React.ReactNode;
  className?: string;
}

export default function ElementWrapper({ element, boardId, scale, children, className = '' }: ElementWrapperProps) {
  const {
    updateElement,
    deleteElement,
    selectedElementIds,
    toggleElementSelection,
    setSelectedElementIds,
    clearStrokeSelection,
    pushHistory,
  } = useStore();
  const [isDragging, setIsDragging] = useState(false);
  const [isResizing, setIsResizing] = useState(false);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const [showFontSizePicker, setShowFontSizePicker] = useState(false);
  const [showNoteEditor, setShowNoteEditor] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);
  const noteEditorRef = useRef<HTMLDivElement>(null);

  const isSelected = selectedElementIds.includes(element.id);

  const customBg = element.color || '#ffffff';
  const customText = getContrastColor(customBg);
  const customBorder = customText === '#ffffff' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)';

  const scheme = Object.values(COLOR_SCHEMES).find(s => s.bg === element.color) || 
                 { bg: customBg, text: customText, border: customBorder };

  const handlePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (e.button !== 0) return;

    pushHistory(boardId);
    clearStrokeSelection();

    if (e.shiftKey) {
      toggleElementSelection(element.id);
    } else if (!isSelected) {
      setSelectedElementIds([element.id]);
    }
    
    setIsDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging) {
      if (isSelected && selectedElementIds.length > 1) {
        // Move all selected elements
        selectedElementIds.forEach(id => {
          const el = useStore.getState().boards.find(b => b.id === boardId)?.elements.find(e => e.id === id);
          if (el) {
            updateElement(boardId, id, {
              x: el.x + e.movementX / scale,
              y: el.y + e.movementY / scale,
            });
          }
        });
      } else {
        // Move only this element
        updateElement(boardId, element.id, {
          x: element.x + e.movementX / scale,
          y: element.y + e.movementY / scale,
        });
      }
    } else if (isResizing) {
      updateElement(boardId, element.id, {
        width: Math.max(100, element.width + e.movementX / scale),
        height: Math.max(50, element.height + e.movementY / scale),
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    if (isDragging) {
      setIsDragging(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (isResizing) {
      setIsResizing(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleResizePointerDown = (e: React.PointerEvent) => {
    e.stopPropagation();
    if (e.button !== 0) return;
    pushHistory(boardId);
    clearStrokeSelection();
    setIsResizing(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleDelete = (e: React.PointerEvent) => {
    e.stopPropagation();
    deleteElement(boardId, element.id);
  };

  const openNoteEditor = () => {
    setShowColorPicker(false);
    setShowFontSizePicker(false);
    setShowNoteEditor(true);
  };

  const closeNoteEditor = () => {
    if (!element.note?.trim()) {
      updateElement(boardId, element.id, { note: undefined });
    }
    setShowNoteEditor(false);
  };

  return (
    <div
      ref={wrapperRef}
      className={`absolute rounded-xl shadow-sm border transition-shadow ${isSelected ? 'ring-2 ring-indigo-500 border-indigo-500 shadow-md' : 'border-neutral-200 dark:border-neutral-700 hover:shadow-md'} group ${className}`}
      style={{
        left: element.x,
        top: element.y,
        width: element.width,
        height: element.height,
        zIndex: isDragging || isSelected ? 50 : 10,
      }}
      onPointerDown={(e) => {
        if (e.button === 0) {
          clearStrokeSelection();
          if (e.shiftKey) {
            e.stopPropagation();
            toggleElementSelection(element.id);
          } else if (!isSelected) {
            e.stopPropagation();
            setSelectedElementIds([element.id]);
          }
        }
      }}
    >
      {/* Name Input */}
      <div className={`absolute -top-17 left-0 right-0 h-6 flex items-center justify-center transition-opacity ${isSelected || element.name ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        <input
          type="text"
          value={element.name || ''}
          onChange={(e) => updateElement(boardId, element.id, { name: e.target.value })}
          placeholder="Name element..."
          className="text-xs px-2 py-1 rounded-md bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-sm focus:outline-none focus:ring-1 focus:ring-indigo-500 text-center text-neutral-600 dark:text-neutral-300 font-medium"
          onPointerDown={(e) => e.stopPropagation()}
        />
      </div>

      {/* Drag Handle & Controls */}
      <div
        className="absolute -top-10 left-0 h-8 w-8 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity bg-white dark:bg-neutral-800 rounded-tl-xl border border-b-0 border-r-0 border-neutral-200 dark:border-neutral-700"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
      >
        <GripHorizontal className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />
      </div>
      
      <div className={`absolute -top-10 right-0 h-8 flex items-center justify-center transition-opacity bg-white dark:bg-neutral-800 rounded-tr-xl border border-b-0 border-l-0 border-neutral-200 dark:border-neutral-700 px-1 gap-1 ${isSelected || showNoteEditor ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'}`}>
        <button
          onPointerDown={(e) => e.stopPropagation()}
          onClick={(e) => {
            e.stopPropagation();
            openNoteEditor();
          }}
          className={`p-1 rounded-md transition-colors pointer-events-auto flex items-center justify-center ${
            element.note || showNoteEditor
              ? 'text-indigo-600 dark:text-indigo-400 bg-indigo-50 dark:bg-indigo-900/30'
              : 'text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-900/30'
          }`}
          title="Add Note"
        >
          <MessageSquare className="w-3.5 h-3.5" />
        </button>
        <div className="relative">
          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              setShowFontSizePicker(!showFontSizePicker);
              setShowColorPicker(false);
            }}
            className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors pointer-events-auto flex items-center justify-center"
            title="Font Size"
          >
            <TypeIcon className="w-3.5 h-3.5" />
          </button>
          
          {showFontSizePicker && (
            <div 
              className="absolute top-full right-0 mt-1 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-lg rounded-xl p-2 flex flex-col gap-1 z-50 w-24"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">Size</div>
              {[12, 14, 16, 18, 24, 32, 48].map(size => (
                <button
                  key={size}
                  className={`text-left px-2 py-1 rounded text-sm ${element.fontSize === size || (!element.fontSize && size === 16) ? 'bg-indigo-50 dark:bg-indigo-900/30 text-indigo-600 dark:text-indigo-400 font-medium' : 'hover:bg-neutral-50 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300'}`}
                  onClick={() => {
                    updateElement(boardId, element.id, { fontSize: size });
                    setShowFontSizePicker(false);
                  }}
                >
                  {size}px
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="relative">
          <button
            onPointerDown={(e) => {
              e.stopPropagation();
              setShowColorPicker(!showColorPicker);
              setShowFontSizePicker(false);
            }}
            className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 rounded-md hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors pointer-events-auto flex items-center justify-center"
          >
            <Palette className="w-3.5 h-3.5" />
          </button>
          
          {showColorPicker && (
            <div 
              className="absolute top-full right-0 mt-1 bg-white dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 shadow-lg rounded-xl p-2 flex flex-col gap-2 z-50 w-48"
              onPointerDown={(e) => e.stopPropagation()}
            >
              <div className="text-xs font-medium text-neutral-500 dark:text-neutral-400 mb-1">Colors</div>
              <div className="grid grid-cols-4 gap-1.5">
                {PREDEFINED_COLORS.map(color => (
                  <button
                    key={color}
                    className={`w-6 h-6 rounded-full border ${element.color === color ? 'border-indigo-500 ring-2 ring-indigo-200 dark:ring-indigo-900' : 'border-neutral-200 dark:border-neutral-700'}`}
                    style={{ backgroundColor: color }}
                    onClick={() => {
                      updateElement(boardId, element.id, { color });
                      setShowColorPicker(false);
                    }}
                  />
                ))}
              </div>
              <div className="mt-1 pt-2 border-t border-neutral-100 dark:border-neutral-700 flex items-center gap-2">
                <input
                  type="color"
                  value={element.color || '#ffffff'}
                  onChange={(e) => updateElement(boardId, element.id, { color: e.target.value })}
                  className="w-6 h-6 p-0 border-0 rounded cursor-pointer"
                />
                <span className="text-xs text-neutral-500 dark:text-neutral-400">Custom</span>
              </div>
            </div>
          )}
        </div>
        <button
          onPointerDown={handleDelete}
          className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-red-500 dark:hover:text-red-400 rounded-md hover:bg-red-50 dark:hover:bg-red-900/30 transition-colors pointer-events-auto flex items-center justify-center"
        >
          <Trash2 className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* Content */}
      <div 
        className="w-full h-full overflow-hidden rounded-xl transition-colors"
        style={{ 
          backgroundColor: scheme.bg,
          borderColor: scheme.border,
          color: scheme.text,
          fontSize: element.fontSize ? `${element.fontSize}px` : undefined,
          '--element-text': scheme.text,
          '--element-border': scheme.border,
          '--element-bg': scheme.bg,
        } as React.CSSProperties}
      >
        {children}
      </div>

      {/* Resize Handle */}
      <div
        className="absolute -bottom-1 -right-1 w-4 h-4 bg-white dark:bg-neutral-800 border border-neutral-300 dark:border-neutral-600 rounded-full cursor-nwse-resize opacity-0 group-hover:opacity-100 transition-opacity z-20"
        onPointerDown={handleResizePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
      />

      {/* Footnote */}
      {(element.note || showNoteEditor) && (
        <div 
          ref={noteEditorRef}
          tabIndex={-1}
          className="absolute top-full left-0 mt-2 p-2 rounded-lg shadow-sm border text-sm w-full transition-all z-30"
          style={{ 
            backgroundColor: element.noteColor || '#fef3c7', 
            borderColor: 'rgba(0,0,0,0.1)',
            color: '#171717'
          }}
          onPointerDown={(e) => e.stopPropagation()}
          onBlurCapture={(e) => {
            if (noteEditorRef.current?.contains(e.relatedTarget as Node | null)) {
              return;
            }
            closeNoteEditor();
          }}
        >
          {showNoteEditor ? (
            <div className="flex flex-col gap-2">
              <textarea
                value={element.note || ''}
                onChange={(e) => updateElement(boardId, element.id, { note: e.target.value })}
                placeholder="Add a note..."
                className="w-full bg-transparent border-none focus:outline-none resize-none text-sm"
                rows={2}
                autoFocus
              />
              <div className="flex gap-1 pt-1 border-t border-black/10">
                {['#fef3c7', '#dcfce7', '#e0e7ff', '#fce7f3', '#f3f4f6'].map(color => (
                  <button
                    key={color}
                    type="button"
                    className={`w-4 h-4 rounded-full border ${element.noteColor === color || (!element.noteColor && color === '#fef3c7') ? 'border-neutral-800' : 'border-transparent'}`}
                    style={{ backgroundColor: color }}
                    onPointerDown={(e) => {
                      e.preventDefault(); // prevent blur
                      updateElement(boardId, element.id, { noteColor: color });
                    }}
                  />
                ))}
              </div>
            </div>
          ) : (
            <div 
              className="cursor-pointer whitespace-pre-wrap break-words"
              onClick={() => openNoteEditor()}
            >
              {element.note}
            </div>
          )}
        </div>
      )}

    </div>
  );
}
