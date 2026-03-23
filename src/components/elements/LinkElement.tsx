import React, { useEffect, useRef, useState } from 'react';
import { LinkElement } from '../../types';
import { useStore } from '../../store/useStore';
import ElementWrapper from './ElementWrapper';
import { Check, ExternalLink, X } from 'lucide-react';

interface Props {
  key?: React.Key;
  element: LinkElement;
  boardId: string;
  scale: number;
}

export default function LinkElementComponent({ element, boardId, scale }: Props) {
  const { updateElement } = useStore();
  const [isEditing, setIsEditing] = useState(!element.url || !element.title);
  const [title, setTitle] = useState(element.title);
  const [url, setUrl] = useState(element.url);
  const editorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!isEditing) {
      setTitle(element.title);
      setUrl(element.url);
    }
  }, [element.title, element.url, isEditing]);

  const saveDraft = () => {
    updateElement(boardId, element.id, { title: title.trim(), url: url.trim() });
    setIsEditing(false);
  };

  const cancelDraft = () => {
    setTitle(element.title);
    setUrl(element.url);
    setIsEditing(false);
  };

  return (
    <ElementWrapper element={element} boardId={boardId} scale={scale}>
      <div className="flex h-full flex-col p-4" onPointerDown={(event) => event.stopPropagation()}>
        {isEditing ? (
          <div
            ref={editorRef}
            className="flex h-full flex-col justify-center gap-2"
            onBlurCapture={(event) => {
              if (editorRef.current?.contains(event.relatedTarget as Node | null)) {
                return;
              }

              if (title.trim() && url.trim()) {
                saveDraft();
              } else {
                cancelDraft();
              }
            }}
          >
            <input
              type="text"
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Link Title"
              className="rounded-lg border bg-white/80 px-3 py-1.5 font-medium focus:outline-none focus:ring-2"
              style={{ color: 'var(--element-text)', borderColor: 'var(--element-border)', fontSize: '1em' }}
              autoFocus
            />
            <input
              type="url"
              value={url}
              onChange={(event) => setUrl(event.target.value)}
              placeholder="https://..."
              className="rounded-lg border bg-white/80 px-3 py-1.5 focus:outline-none focus:ring-2"
              style={{ color: 'var(--element-text)', borderColor: 'var(--element-border)', fontSize: '0.85em' }}
            />
            <div className="flex justify-end gap-1 pt-1">
              <button
                type="button"
                onClick={saveDraft}
                disabled={!title.trim() || !url.trim()}
                className="rounded-md p-1 text-green-600 transition-colors hover:bg-green-50 disabled:opacity-40"
              >
                <Check className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={cancelDraft}
                className="rounded-md p-1 text-red-600 transition-colors hover:bg-red-50"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (
          <div className="group relative flex h-full flex-col items-center justify-center text-center">
            <a
              href={element.url || '#'}
              target={element.url ? '_blank' : undefined}
              rel="noopener noreferrer"
              className="flex max-w-full items-center gap-2 truncate rounded-lg px-4 py-2 font-semibold transition-colors hover:underline"
              style={{ color: 'var(--element-text)', fontSize: '1.2em' }}
              onClick={(event) => {
                event.stopPropagation();
                if (!element.url || isEditing) {
                  event.preventDefault();
                }
              }}
            >
              <span className="truncate">{element.title || element.url || 'Empty Link'}</span>
              <ExternalLink className="w-4 h-4 flex-shrink-0 opacity-50" />
            </a>
            <button
              type="button"
              onPointerDown={(event) => event.stopPropagation()}
              onClick={(event) => {
                event.stopPropagation();
                setTitle(element.title);
                setUrl(element.url);
                setIsEditing(true);
              }}
              className="absolute top-0 right-0 rounded bg-black/5 px-2 py-1 text-xs opacity-0 transition-opacity group-hover:opacity-100 hover:bg-black/10"
              style={{ color: 'var(--element-text)' }}
            >
              Edit
            </button>
          </div>
        )}
      </div>
    </ElementWrapper>
  );
}
