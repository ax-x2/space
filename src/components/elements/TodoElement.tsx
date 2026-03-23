import React, { useState } from 'react';
import { TodoElement, TodoItem } from '../../types';
import { useStore } from '../../store/useStore';
import ElementWrapper from './ElementWrapper';
import { v4 as uuidv4 } from 'uuid';
import { Check, Plus, Trash2, Edit2, X } from 'lucide-react';
import Markdown from '../Markdown';

interface Props {
  key?: React.Key;
  element: TodoElement;
  boardId: string;
  scale: number;
}

export default function TodoElementComponent({ element, boardId, scale }: Props) {
  const { updateElement } = useStore();
  const [newItemText, setNewItemText] = useState('');
  const [newItemDescription, setNewItemDescription] = useState('');
  const [editingItemId, setEditingItemId] = useState<string | null>(null);
  const [editItemText, setEditItemText] = useState('');
  const [editItemDescription, setEditItemDescription] = useState('');

  const baseFontSize = element.fontSize || 16;
  const titleFontSize = Math.max(baseFontSize * 1.15, 14);
  const bodyFontSize = Math.max(baseFontSize, 12);
  const descriptionFontSize = Math.max(baseFontSize * 0.85, 11);
  const controlPadding = Math.max(6, baseFontSize * 0.5);
  const checkboxSize = Math.max(18, baseFontSize * 1.15);

  const handleAddItem = (event: React.FormEvent) => {
    event.preventDefault();
    if (!newItemText.trim()) {
      return;
    }

    const newItem: TodoItem = {
      id: uuidv4(),
      text: newItemText.trim(),
      description: newItemDescription.trim(),
      completed: false,
    };

    updateElement(boardId, element.id, {
      items: [...element.items, newItem],
    });

    setNewItemText('');
    setNewItemDescription('');
  };

  const startEditing = (item: TodoItem) => {
    setEditingItemId(item.id);
    setEditItemText(item.text);
    setEditItemDescription(item.description || '');
  };

  const saveEdit = () => {
    if (!editingItemId || !editItemText.trim()) {
      setEditingItemId(null);
      return;
    }

    updateElement(boardId, element.id, {
      items: element.items.map((item) =>
        item.id === editingItemId
          ? {
              ...item,
              text: editItemText.trim(),
              description: editItemDescription.trim(),
            }
          : item,
      ),
    });

    setEditingItemId(null);
  };

  const toggleItem = (itemId: string) => {
    updateElement(boardId, element.id, {
      items: element.items.map((item) =>
        item.id === itemId ? { ...item, completed: !item.completed } : item,
      ),
    });
  };

  const deleteItem = (itemId: string) => {
    updateElement(boardId, element.id, {
      items: element.items.filter((item) => item.id !== itemId),
    });
  };

  return (
    <ElementWrapper element={element} boardId={boardId} scale={scale}>
      <div className="flex h-full flex-col p-4" onPointerDown={(event) => event.stopPropagation()}>
        <textarea
          value={element.title}
          onChange={(event) => updateElement(boardId, element.id, { title: event.target.value })}
          rows={2}
          className="mb-2 resize-none border-b bg-transparent pb-1 font-bold focus:outline-none"
          style={{
            color: 'var(--element-text)',
            borderColor: 'var(--element-border)',
            fontSize: `${titleFontSize}px`,
          }}
          placeholder="List Title"
        />
        <div className="mb-4 opacity-85">
          <Markdown source={element.title} emptyText="Markdown title preview" />
        </div>

        <div className="custom-scrollbar mb-4 flex-1 space-y-2 overflow-y-auto">
          {element.items.map((item) => (
            <div
              key={item.id}
              className="group flex items-start gap-2 border-b pb-2 last:border-0"
              style={{ borderColor: 'var(--element-border)' }}
            >
              <button
                onClick={() => toggleItem(item.id)}
                className={`mt-1 flex flex-shrink-0 items-center justify-center rounded-md border transition-colors ${
                  item.completed ? 'text-white' : 'bg-white'
                }`}
                style={{
                  borderColor: 'var(--element-border)',
                  backgroundColor: item.completed ? 'var(--element-text)' : 'white',
                  width: checkboxSize,
                  height: checkboxSize,
                }}
              >
                {item.completed && (
                  <Check
                    className="w-3 h-3"
                    style={{ width: checkboxSize * 0.6, height: checkboxSize * 0.6 }}
                  />
                )}
              </button>

              {editingItemId === item.id ? (
                <div className="flex flex-1 flex-col gap-1">
                  <textarea
                    value={editItemText}
                    onChange={(event) => setEditItemText(event.target.value)}
                    rows={2}
                    className="element-bg w-full resize-none rounded border px-2 py-1 focus:outline-none"
                    style={{
                      color: 'var(--element-text)',
                      borderColor: 'var(--element-border)',
                      fontSize: `${bodyFontSize}px`,
                    }}
                    autoFocus
                  />
                  <Markdown source={editItemText} emptyText="Item preview" className="px-1 opacity-85" />
                  <textarea
                    value={editItemDescription}
                    onChange={(event) => setEditItemDescription(event.target.value)}
                    placeholder="Description (optional)"
                    className="element-bg w-full resize-none rounded border px-2 py-1 focus:outline-none"
                    style={{
                      color: 'var(--element-text)',
                      borderColor: 'var(--element-border)',
                      fontSize: `${descriptionFontSize}px`,
                    }}
                    rows={2}
                  />
                  {editItemDescription.trim() && (
                    <Markdown source={editItemDescription} className="px-1 opacity-75" />
                  )}
                  <div className="flex justify-end gap-1">
                    <button onClick={saveEdit} className="hover-element-bg rounded p-1 text-green-600">
                      <Check className="w-4 h-4" />
                    </button>
                    <button onClick={() => setEditingItemId(null)} className="hover-element-bg rounded p-1 text-red-600">
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ) : (
                <div className="flex min-w-0 flex-1 flex-col">
                  <div
                    className={`transition-all ${item.completed ? 'line-through opacity-50' : ''}`}
                    style={{ color: 'var(--element-text)', fontSize: `${bodyFontSize}px` }}
                  >
                    <Markdown source={item.text} emptyText="Empty item" />
                  </div>
                  {item.description && (
                    <div
                      className={`mt-0.5 break-words opacity-70 ${item.completed ? 'line-through opacity-40' : ''}`}
                      style={{ color: 'var(--element-text)', fontSize: `${descriptionFontSize}px` }}
                    >
                      <Markdown source={item.description} />
                    </div>
                  )}
                </div>
              )}

              {editingItemId !== item.id && (
                <div className="flex flex-col gap-1 opacity-0 transition-opacity group-hover:opacity-100">
                  <button
                    onClick={() => startEditing(item)}
                    className="p-1 transition-colors hover:text-blue-500"
                    style={{ color: 'var(--element-text)' }}
                  >
                    <Edit2 className="w-3 h-3" />
                  </button>
                  <button
                    onClick={() => deleteItem(item.id)}
                    className="p-1 transition-colors hover:text-red-500"
                    style={{ color: 'var(--element-text)' }}
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>

        <form onSubmit={handleAddItem} className="mt-auto flex flex-col gap-2">
          <textarea
            value={newItemText}
            onChange={(event) => setNewItemText(event.target.value)}
            placeholder="Add item..."
            rows={2}
            className="element-bg w-full resize-none rounded-lg border focus:outline-none focus:ring-2"
            style={{
              color: 'var(--element-text)',
              borderColor: 'var(--element-border)',
              fontSize: `${bodyFontSize}px`,
              padding: `${controlPadding}px`,
            }}
          />
          <Markdown source={newItemText} emptyText="Item preview" className="px-1 opacity-85" />
          {newItemText.trim() && (
            <textarea
              value={newItemDescription}
              onChange={(event) => setNewItemDescription(event.target.value)}
              placeholder="Description (optional)"
              className="element-bg w-full resize-none rounded-lg border focus:outline-none focus:ring-2"
              style={{
                color: 'var(--element-text)',
                borderColor: 'var(--element-border)',
                fontSize: `${descriptionFontSize}px`,
                padding: `${controlPadding}px`,
              }}
              rows={2}
            />
          )}
          {newItemDescription.trim() && (
            <Markdown source={newItemDescription} className="px-1 opacity-75" />
          )}
          <button
            type="submit"
            disabled={!newItemText.trim()}
            className="flex w-full items-center justify-center gap-1 rounded-lg transition-colors disabled:opacity-50"
            style={{
              backgroundColor: 'var(--element-text)',
              color: 'var(--element-bg, white)',
              padding: `${Math.max(6, controlPadding)}px`,
              fontSize: `${bodyFontSize}px`,
            }}
          >
            <Plus className="w-4 h-4" /> Add
          </button>
        </form>
      </div>
    </ElementWrapper>
  );
}
