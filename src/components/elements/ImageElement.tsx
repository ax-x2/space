import React, { useState } from 'react';
import { ImageElement } from '../../types';
import { useStore } from '../../store/useStore';
import ElementWrapper from './ElementWrapper';
import { Image as ImageIcon, Upload } from 'lucide-react';

interface Props {
  key?: React.Key;
  element: ImageElement;
  boardId: string;
  scale: number;
}

export default function ImageElementComponent({ element, boardId, scale }: Props) {
  const { updateElement } = useStore();
  const [urlInput, setUrlInput] = useState('');

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (event) => {
        updateElement(boardId, element.id, { url: event.target?.result as string });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleUrlSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (urlInput.trim()) {
      updateElement(boardId, element.id, { url: urlInput.trim() });
    }
  };

  return (
    <ElementWrapper element={element} boardId={boardId} scale={scale} className={!element.url ? 'bg-neutral-50 border-neutral-200' : 'bg-transparent border-none shadow-none'}>
      {!element.url ? (
        <div className="w-full h-full flex flex-col items-center justify-center p-4 gap-4" onPointerDown={(e) => e.stopPropagation()}>
          <div className="w-12 h-12 bg-neutral-100 rounded-full flex items-center justify-center text-neutral-400">
            <ImageIcon className="w-6 h-6" />
          </div>
          
          <label className="flex items-center gap-2 px-4 py-2 bg-indigo-50 text-indigo-600 rounded-lg cursor-pointer hover:bg-indigo-100 transition-colors text-sm font-medium">
            <Upload className="w-4 h-4" />
            Upload Image
            <input type="file" accept="image/*" onChange={handleFileUpload} className="hidden" />
          </label>
          
          <div className="flex items-center gap-2 w-full max-w-xs">
            <div className="h-px bg-neutral-200 flex-1" />
            <span className="text-xs text-neutral-400 font-medium">OR</span>
            <div className="h-px bg-neutral-200 flex-1" />
          </div>

          <form onSubmit={handleUrlSubmit} className="flex gap-2 w-full max-w-xs">
            <input
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste image URL..."
              className="flex-1 px-3 py-1.5 rounded-lg border border-neutral-200 bg-white focus:outline-none focus:ring-2 focus:ring-indigo-400 text-sm"
            />
            <button
              type="submit"
              disabled={!urlInput.trim()}
              className="px-3 py-1.5 bg-neutral-800 text-white rounded-lg text-sm font-medium hover:bg-neutral-900 transition-colors disabled:opacity-50"
            >
              Add
            </button>
          </form>
        </div>
      ) : (
        <img
          src={element.url}
          alt="Canvas Element"
          className="w-full h-full object-contain pointer-events-none rounded-xl"
          draggable={false}
        />
      )}
    </ElementWrapper>
  );
}
