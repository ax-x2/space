import React, { useState, useRef, useEffect } from 'react';
import { TextElement } from '../../types';
import { useStore } from '../../store/useStore';
import ElementWrapper from './ElementWrapper';
import { Bold, Italic, Underline, AlignLeft, AlignCenter, AlignRight, Strikethrough } from 'lucide-react';
import Markdown from '../Markdown';

interface Props {
  key?: React.Key;
  element: TextElement;
  boardId: string;
  scale: number;
}

export default function TextElementComponent({ element, boardId, scale }: Props) {
  const { updateElement } = useStore();
  const [content, setContent] = useState(element.content);
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const [isEditing, setIsEditing] = useState(!element.content);

  useEffect(() => {
    setContent(element.content);
  }, [element.content]);

  const handleBlur = () => {
    setIsEditing(false);
  };

  const toggleFormat = (key: keyof TextElement, value: any, defaultValue: any) => {
    updateElement(boardId, element.id, { [key]: element[key] === value ? defaultValue : value });
  };

  return (
    <ElementWrapper element={element} boardId={boardId} scale={scale}>
      <div className="relative w-full h-full group" onPointerDown={(e) => e.stopPropagation()}>
        {isEditing && (
          <div className="absolute -top-10 left-0 bg-white border border-neutral-200 shadow-md rounded-lg p-1 flex gap-1 z-50">
            <button
              onPointerDown={(e) => { e.preventDefault(); toggleFormat('fontWeight', 'bold', 'normal'); }}
              className={`p-1.5 rounded-md transition-colors ${element.fontWeight === 'bold' ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              <Bold className="w-4 h-4" />
            </button>
            <button
              onPointerDown={(e) => { e.preventDefault(); toggleFormat('fontStyle', 'italic', 'normal'); }}
              className={`p-1.5 rounded-md transition-colors ${element.fontStyle === 'italic' ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              <Italic className="w-4 h-4" />
            </button>
            <button
              onPointerDown={(e) => { e.preventDefault(); toggleFormat('textDecoration', 'underline', 'none'); }}
              className={`p-1.5 rounded-md transition-colors ${element.textDecoration === 'underline' ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              <Underline className="w-4 h-4" />
            </button>
            <button
              onPointerDown={(e) => { e.preventDefault(); toggleFormat('textDecoration', 'line-through', 'none'); }}
              className={`p-1.5 rounded-md transition-colors ${element.textDecoration === 'line-through' ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              <Strikethrough className="w-4 h-4" />
            </button>
            <div className="w-px h-6 bg-neutral-200 mx-1 self-center" />
            <button
              onPointerDown={(e) => { e.preventDefault(); updateElement(boardId, element.id, { textAlign: 'left' }); }}
              className={`p-1.5 rounded-md transition-colors ${element.textAlign === 'left' || !element.textAlign ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              <AlignLeft className="w-4 h-4" />
            </button>
            <button
              onPointerDown={(e) => { e.preventDefault(); updateElement(boardId, element.id, { textAlign: 'center' }); }}
              className={`p-1.5 rounded-md transition-colors ${element.textAlign === 'center' ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              <AlignCenter className="w-4 h-4" />
            </button>
            <button
              onPointerDown={(e) => { e.preventDefault(); updateElement(boardId, element.id, { textAlign: 'right' }); }}
              className={`p-1.5 rounded-md transition-colors ${element.textAlign === 'right' ? 'bg-indigo-100 text-indigo-700' : 'text-neutral-500 hover:bg-neutral-100'}`}
            >
              <AlignRight className="w-4 h-4" />
            </button>
          </div>
        )}
        {isEditing ? (
          <div className="grid h-full min-h-0 grid-rows-[1fr_1fr]">
            <textarea
              ref={textareaRef}
              value={content}
              onChange={(e) => {
                setContent(e.target.value);
                updateElement(boardId, element.id, { content: e.target.value });
              }}
              onBlur={handleBlur}
              placeholder="Type markdown..."
              autoFocus
              className="w-full min-h-0 resize-none bg-transparent px-4 py-3 focus:outline-none focus:ring-2 focus:ring-indigo-500/50 rounded-t-xl border-b"
              style={{
                color: 'var(--element-text)',
                borderColor: 'var(--element-border)',
                fontSize: 'inherit',
                fontWeight: element.fontWeight || 'normal',
                fontStyle: element.fontStyle || 'normal',
                textDecoration: element.textDecoration || 'none',
                textAlign: element.textAlign || 'left',
              }}
            />
            <div className="min-h-0 overflow-auto px-4 py-3">
              <Markdown
                source={content}
                emptyText="Live preview"
                className="h-full"
              />
            </div>
          </div>
        ) : (
          <button
            type="button"
            onDoubleClick={() => setIsEditing(true)}
            onClick={() => setIsEditing(true)}
            className="h-full w-full px-4 py-3 text-left"
            style={{
              color: 'var(--element-text)',
              fontSize: 'inherit',
              fontWeight: element.fontWeight || 'normal',
              fontStyle: element.fontStyle || 'normal',
              textDecoration: element.textDecoration || 'none',
              textAlign: element.textAlign || 'left',
            }}
          >
            <Markdown source={element.content} emptyText="Click to add markdown text..." />
          </button>
        )}
      </div>
    </ElementWrapper>
  );
}
