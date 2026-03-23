import React, { useState, useRef } from 'react';
import { useStore } from '../store/useStore';
import { Plus, Layout, Trash2, Clock, Edit2, Download, Upload, Settings, X, Moon, Sun } from 'lucide-react';
import { createBoardExport, createWorkspaceExport, isBoardExport, normalizeWorkspace } from '../lib/workspace';

const downloadJson = (filename: string, payload: unknown) => {
  const dataStr = `data:text/json;charset=utf-8,${encodeURIComponent(JSON.stringify(payload, null, 2))}`;
  const downloadAnchorNode = document.createElement('a');
  downloadAnchorNode.setAttribute('href', dataStr);
  downloadAnchorNode.setAttribute('download', filename);
  document.body.appendChild(downloadAnchorNode);
  downloadAnchorNode.click();
  downloadAnchorNode.remove();
};

export default function Dashboard() {
  const { boards, createBoard, setCurrentBoardId, deleteBoard, updateBoard, replaceWorkspace, currentBoardId, theme, setTheme, backgroundColor, setBackgroundColor, showClock, showSeconds } = useStore();
  const [newBoardName, setNewBoardName] = useState('');
  const [editingBoardId, setEditingBoardId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (newBoardName.trim()) {
      createBoard(newBoardName.trim());
      setNewBoardName('');
    }
  };

  const handleRenameStart = (id: string, currentName: string) => {
    setEditingBoardId(id);
    setEditName(currentName);
  };

  const handleRenameSave = (id: string) => {
    if (editName.trim()) {
      updateBoard(id, { name: editName.trim() });
    }
    setEditingBoardId(null);
  };

  const handleExport = (boardId: string) => {
    const board = boards.find(b => b.id === boardId);
    if (!board) return;

    downloadJson(`${board.name.replace(/\s+/g, '_')}_space.json`, createBoardExport(board));
  };

  const handleWorkspaceExport = () => {
    downloadJson(
      'space-workspace.json',
      createWorkspaceExport({
        version: 1,
        boards,
        currentBoardId,
        theme,
        backgroundColor,
        showClock,
        showSeconds,
      }),
    );
  };

  const handleImport = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(event.target?.result as string);
        if (isBoardExport(parsed)) {
          createBoard(parsed.name, parsed);
        } else if (parsed && typeof parsed === 'object' && Array.isArray((parsed as any).boards)) {
          replaceWorkspace(normalizeWorkspace(parsed));
        } else {
          alert("Invalid board file format.");
        }
      } catch (error) {
        alert("Error parsing file.");
      }
    };
    reader.readAsText(file);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="flex h-full">
      {/* Sidebar */}
      <div className="w-64 bg-white dark:bg-neutral-900 border-r border-neutral-200 dark:border-neutral-800 flex flex-col">
        <div className="p-4 border-b border-neutral-200 dark:border-neutral-800">
          <h1 className="text-xl font-semibold flex items-center gap-2 dark:text-white">
            <Layout className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
            Space
          </h1>
        </div>
        
        <div className="flex-1 overflow-y-auto p-4">
          <h2 className="text-xs font-semibold text-neutral-500 dark:text-neutral-400 uppercase tracking-wider mb-3">Your Spaces</h2>
          <div className="space-y-1">
            {boards.map((board) => (
              <div
                key={board.id}
                className="group flex items-center justify-between p-2 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer transition-colors"
                onClick={() => setCurrentBoardId(board.id)}
              >
                {editingBoardId === board.id ? (
                  <input
                    type="text"
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    onBlur={() => handleRenameSave(board.id)}
                    onKeyDown={(e) => e.key === 'Enter' && handleRenameSave(board.id)}
                    autoFocus
                    className="flex-1 text-sm font-medium bg-white dark:bg-neutral-800 border border-indigo-300 dark:border-indigo-500 rounded px-1 py-0.5 outline-none dark:text-white"
                    onClick={(e) => e.stopPropagation()}
                  />
                ) : (
                  <span className="truncate text-sm font-medium dark:text-neutral-200">{board.name}</span>
                )}
                
                <div className="flex items-center opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRenameStart(board.id, board.name);
                    }}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    title="Rename"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleExport(board.id);
                    }}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-green-600 dark:hover:text-green-400 transition-colors"
                    title="Export"
                  >
                    <Download className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      deleteBoard(board.id);
                    }}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                    title="Delete"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
            {boards.length === 0 && (
              <p className="text-sm text-neutral-500 dark:text-neutral-400 italic">No spaces yet.</p>
            )}
          </div>
        </div>
        
        <div className="p-4 border-t border-neutral-200 dark:border-neutral-800 flex flex-col gap-2">
          <button
            onClick={() => setShowSettings(true)}
            className="w-full py-2 px-4 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Settings className="w-4 h-4" />
            Settings
          </button>
          <input
            type="file"
            accept=".json"
            ref={fileInputRef}
            onChange={handleImport}
            className="hidden"
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            className="w-full py-2 px-4 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Upload className="w-4 h-4" />
            Import JSON
          </button>
          <button
            onClick={handleWorkspaceExport}
            className="w-full py-2 px-4 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 text-neutral-700 dark:text-neutral-300 rounded-xl text-sm font-medium transition-colors flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" />
            Export Workspace
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 bg-neutral-50 dark:bg-neutral-950 p-8 overflow-y-auto">
        <div className="max-w-4xl mx-auto">
          <div className="mb-12">
            <h2 className="text-3xl font-bold mb-2 dark:text-white">Welcome back</h2>
            <p className="text-neutral-500 dark:text-neutral-400">Create a new space or jump back into your recent work.</p>
          </div>

          <form onSubmit={handleCreate} className="mb-12 bg-white dark:bg-neutral-900 p-6 rounded-2xl shadow-sm border border-neutral-200 dark:border-neutral-800">
            <h3 className="text-lg font-medium mb-4 dark:text-white">Create a new space</h3>
            <div className="flex gap-3">
              <input
                type="text"
                value={newBoardName}
                onChange={(e) => setNewBoardName(e.target.value)}
                placeholder="e.g., Project Alpha, Weekly Planning..."
                className="flex-1 px-4 py-2 bg-neutral-50 dark:bg-neutral-800 border border-neutral-200 dark:border-neutral-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 dark:text-white transition-all"
              />
              <button
                type="submit"
                disabled={!newBoardName.trim()}
                className="px-6 py-2 bg-indigo-600 text-white rounded-xl font-medium hover:bg-indigo-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
              >
                <Plus className="w-4 h-4" />
                Create
              </button>
            </div>
          </form>

          <div>
            <h3 className="text-lg font-medium mb-4 flex items-center gap-2 dark:text-white">
              <Clock className="w-5 h-5 text-neutral-400 dark:text-neutral-500" />
              Recent Spaces
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {[...boards].sort((a, b) => b.updatedAt - a.updatedAt).map((board) => (
                <div
                  key={board.id}
                  onClick={() => setCurrentBoardId(board.id)}
                  className="bg-white dark:bg-neutral-900 p-5 rounded-2xl border border-neutral-200 dark:border-neutral-800 shadow-sm hover:shadow-md hover:border-indigo-200 dark:hover:border-indigo-500/50 cursor-pointer transition-all group relative"
                >
                  <h4 className="font-medium text-lg mb-2 group-hover:text-indigo-600 dark:group-hover:text-indigo-400 transition-colors truncate pr-8 dark:text-white">{board.name}</h4>
                  <p className="text-xs text-neutral-400 dark:text-neutral-500">
                    Updated {new Date(board.updatedAt).toLocaleDateString()}
                  </p>
                  <div className="mt-4 flex gap-2 text-xs text-neutral-500 dark:text-neutral-400">
                    <span className="bg-neutral-100 dark:bg-neutral-800 px-2 py-1 rounded-md">{board.elements.length} elements</span>
                    <span className="bg-neutral-100 dark:bg-neutral-800 px-2 py-1 rounded-md">{board.groups?.length || 0} groups</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
      {/* Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white dark:bg-neutral-800 rounded-2xl shadow-xl w-full max-w-md overflow-hidden">
            <div className="flex items-center justify-between p-4 border-b border-neutral-200 dark:border-neutral-700">
              <h2 className="text-lg font-semibold flex items-center gap-2 dark:text-white">
                <Settings className="w-5 h-5" />
                Settings
              </h2>
              <button
                onClick={() => setShowSettings(false)}
                className="p-2 hover:bg-neutral-100 dark:hover:bg-neutral-700 rounded-full transition-colors dark:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            
            <div className="p-6 space-y-6">
              {/* Theme Setting */}
              <div>
                <h3 className="text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-3">Theme</h3>
                <div className="flex gap-3">
                  <button
                    onClick={() => setTheme('light')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl border-2 transition-colors ${
                      theme === 'light' 
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' 
                        : 'border-neutral-200 hover:border-indigo-300 dark:border-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <Sun className="w-4 h-4" />
                    Light
                  </button>
                  <button
                    onClick={() => setTheme('dark')}
                    className={`flex-1 flex items-center justify-center gap-2 py-2 px-4 rounded-xl border-2 transition-colors ${
                      theme === 'dark' 
                        ? 'border-indigo-600 bg-indigo-50 text-indigo-700 dark:bg-indigo-900/30 dark:text-indigo-300' 
                        : 'border-neutral-200 hover:border-indigo-300 dark:border-neutral-700 dark:text-neutral-300'
                    }`}
                  >
                    <Moon className="w-4 h-4" />
                    Dark
                  </button>
                </div>
              </div>

              {/* Background Color Setting */}
              <div>
                <h3 className="text-sm font-medium text-neutral-700 dark:text-neutral-300 mb-3">Canvas Background Color</h3>
                <div className="flex items-center gap-3">
                  <input
                    type="color"
                    value={backgroundColor}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="w-10 h-10 rounded cursor-pointer border-0 p-0"
                  />
                  <input
                    type="text"
                    value={backgroundColor}
                    onChange={(e) => setBackgroundColor(e.target.value)}
                    className="flex-1 px-3 py-2 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/50 dark:text-white"
                  />
                </div>
                <div className="flex gap-2 mt-3">
                  {['#f5f5f5', '#ffffff', '#171717', '#1e1e2e', '#fdf6e3'].map(color => (
                    <button
                      key={color}
                      onClick={() => setBackgroundColor(color)}
                      className={`w-6 h-6 rounded-full border-2 ${backgroundColor === color ? 'border-indigo-500' : 'border-neutral-300 dark:border-neutral-600'}`}
                      style={{ backgroundColor: color }}
                      title={color}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
