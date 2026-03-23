import React, { useState } from 'react';
import { Board, CanvasElement, Group } from '../types';
import { useStore } from '../store/useStore';
import { Search, Layers, Type, CheckSquare, Image as ImageIcon, Link2, Eye, EyeOff, ChevronDown, ChevronRight, Edit2, Trash2, Timer } from 'lucide-react';

interface ElementsOverviewProps {
  board: Board;
}

export default function ElementsOverview({ board }: ElementsOverviewProps) {
  const { updateGroup, updateElement, setSelectedElementIds, deleteGroup, deleteElement } = useStore();
  const [searchQuery, setSearchQuery] = useState('');
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editName, setEditName] = useState('');

  const toggleGroupExpand = (groupId: string) => {
    setExpandedGroups(prev => ({ ...prev, [groupId]: !prev[groupId] }));
  };

  const handlePanToElement = (elementId: string) => {
    setSelectedElementIds([elementId]);
    window.dispatchEvent(new CustomEvent('pan-to-element', { detail: { id: elementId } }));
  };

  const getElementIcon = (type: string) => {
    switch (type) {
      case 'text': return <Type className="w-3 h-3" />;
      case 'todo': return <CheckSquare className="w-3 h-3" />;
      case 'image': return <ImageIcon className="w-3 h-3" />;
      case 'link': return <Link2 className="w-3 h-3" />;
      case 'timer': return <Timer className="w-3 h-3" />;
      default: return null;
    }
  };

  const getElementName = (element: CanvasElement) => {
    if (element.name) return element.name;
    switch (element.type) {
      case 'text': return element.content.substring(0, 20) || 'Empty Text';
      case 'todo': return element.title || 'To-Do List';
      case 'link': return element.title || 'Link';
      case 'image': return 'Image';
      case 'timer': return 'Timer';
      default: return 'Element';
    }
  };

  const handleRenameStart = (id: string, currentName: string) => {
    setEditingId(id);
    setEditName(currentName);
  };

  const handleRenameSave = (id: string, isGroup: boolean) => {
    if (editName.trim()) {
      if (isGroup) {
        updateGroup(board.id, id, { name: editName.trim() });
      } else {
        updateElement(board.id, id, { name: editName.trim() });
      }
    }
    setEditingId(null);
  };

  const filteredGroups = (board.groups || []).filter(g => 
    g.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    g.elementIds.some(eId => {
      const el = board.elements.find(e => e.id === eId);
      return el && getElementName(el).toLowerCase().includes(searchQuery.toLowerCase());
    })
  );

  const ungroupedElements = board.elements.filter(e => !e.groupId && getElementName(e).toLowerCase().includes(searchQuery.toLowerCase()));

  return (
    <div className="bg-white/90 dark:bg-neutral-800/90 backdrop-blur-md rounded-2xl shadow-lg border border-neutral-200/50 dark:border-neutral-700/50 p-4 h-full flex flex-col pointer-events-auto w-72">
      <div className="flex items-center gap-2 mb-4 text-neutral-800 dark:text-neutral-200 font-semibold">
        <Layers className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
        <h2>Elements Overview</h2>
      </div>
      
      <div className="relative mb-4">
        <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-neutral-400 dark:text-neutral-500" />
        <input
          type="text"
          placeholder="Search elements..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full pl-9 pr-3 py-2 bg-neutral-100 dark:bg-neutral-900 border-transparent rounded-xl text-sm text-neutral-800 dark:text-neutral-200 placeholder-neutral-400 dark:placeholder-neutral-500 focus:bg-white dark:focus:bg-neutral-800 focus:border-indigo-300 dark:focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100 dark:focus:ring-indigo-900/30 transition-all outline-none"
        />
      </div>

      <div className="flex-1 overflow-y-auto space-y-1 custom-scrollbar pr-1">
        {/* Groups */}
        {filteredGroups.map(group => {
          const isExpanded = expandedGroups[group.id];
          const groupElements = group.elementIds
            .map(id => board.elements.find(e => e.id === id))
            .filter(Boolean) as CanvasElement[];

          return (
            <div key={group.id} className="mb-2">
              <div className="flex items-center justify-between group/item px-2 py-1.5 rounded-lg hover:bg-indigo-50 dark:hover:bg-indigo-900/30 transition-colors">
                <div className="flex items-center gap-2 flex-1 overflow-hidden">
                  <button 
                    onClick={() => toggleGroupExpand(group.id)}
                    className="flex-shrink-0"
                  >
                    {isExpanded ? <ChevronDown className="w-4 h-4 text-neutral-400 dark:text-neutral-500" /> : <ChevronRight className="w-4 h-4 text-neutral-400 dark:text-neutral-500" />}
                  </button>
                  
                  {editingId === group.id ? (
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={() => handleRenameSave(group.id, true)}
                      onKeyDown={(e) => e.key === 'Enter' && handleRenameSave(group.id, true)}
                      autoFocus
                      className="flex-1 text-sm font-medium bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-indigo-300 dark:border-indigo-500 rounded px-1 py-0.5 outline-none w-full"
                    />
                  ) : (
                    <span 
                      className="text-sm font-medium text-neutral-700 dark:text-neutral-300 truncate cursor-pointer flex-1"
                      onClick={() => toggleGroupExpand(group.id)}
                    >
                      {group.name}
                    </span>
                  )}
                  <span className="text-xs text-neutral-400 dark:text-neutral-500 bg-neutral-100 dark:bg-neutral-900 px-1.5 py-0.5 rounded-md flex-shrink-0">{groupElements.length}</span>
                </div>
                <div className="flex items-center opacity-0 group-hover/item:opacity-100 transition-opacity ml-2">
                  <button
                    onClick={() => handleRenameStart(group.id, group.name)}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    title="Rename Group"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => updateGroup(board.id, group.id, { hidden: !group.hidden })}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    title={group.hidden ? "Show Group" : "Hide Group"}
                  >
                    {group.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => deleteGroup(board.id, group.id)}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                    title="Ungroup"
                  >
                    <Layers className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              
              {isExpanded && (
                <div className="ml-6 space-y-1 mt-1 border-l-2 border-neutral-100 dark:border-neutral-700 pl-2">
                  {groupElements.map(el => (
                    <div key={el.id} className="flex items-center justify-between group/el px-2 py-1.5 rounded-md hover:bg-neutral-100 dark:hover:bg-neutral-700/50 transition-colors">
                      <div className="flex items-center gap-2 flex-1 overflow-hidden">
                        <span className="text-neutral-400 dark:text-neutral-500 flex-shrink-0">{getElementIcon(el.type)}</span>
                        {el.color && el.color !== '#ffffff' && (
                          <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: el.color }} />
                        )}
                        {el.hidden && <EyeOff className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />}
                        {editingId === el.id ? (
                          <input
                            type="text"
                            value={editName}
                            onChange={(e) => setEditName(e.target.value)}
                            onBlur={() => handleRenameSave(el.id, false)}
                            onKeyDown={(e) => e.key === 'Enter' && handleRenameSave(el.id, false)}
                            autoFocus
                            className="flex-1 text-xs bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-indigo-300 dark:border-indigo-500 rounded px-1 py-0.5 outline-none w-full"
                          />
                        ) : (
                          <button
                            onClick={() => handlePanToElement(el.id)}
                            className="text-xs text-neutral-600 dark:text-neutral-400 truncate text-left flex-1"
                          >
                            {getElementName(el)}
                          </button>
                        )}
                      </div>
                      <div className="flex items-center opacity-0 group-hover/el:opacity-100 transition-opacity ml-1">
                        <button
                          onClick={() => handleRenameStart(el.id, getElementName(el))}
                          className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                          title="Rename Element"
                        >
                          <Edit2 className="w-3 h-3" />
                        </button>
                        <button
                          onClick={() => updateElement(board.id, el.id, { hidden: !el.hidden })}
                          className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                          title={el.hidden ? 'Show Element' : 'Hide Element'}
                        >
                          {el.hidden ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                        </button>
                        <button
                          onClick={() => deleteElement(board.id, el.id)}
                          className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                          title="Delete Element"
                        >
                          <Trash2 className="w-3 h-3" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}

        {/* Ungrouped Elements */}
        {ungroupedElements.length > 0 && (
          <div className="pt-2 mt-2 border-t border-neutral-100 dark:border-neutral-700">
            <h3 className="text-xs font-semibold text-neutral-400 dark:text-neutral-500 uppercase tracking-wider mb-2 px-2">Ungrouped</h3>
            {ungroupedElements.map(el => (
              <div key={el.id} className="flex items-center justify-between group/el px-2 py-1.5 rounded-lg hover:bg-neutral-100 dark:hover:bg-neutral-700/50 transition-colors">
                <div className="flex items-center gap-2 flex-1 overflow-hidden">
                  <span className="text-neutral-400 dark:text-neutral-500 flex-shrink-0">{getElementIcon(el.type)}</span>
                  {el.color && el.color !== '#ffffff' && (
                    <span className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: el.color }} />
                  )}
                  {el.hidden && <EyeOff className="w-3 h-3 text-neutral-400 dark:text-neutral-500" />}
                  {editingId === el.id ? (
                    <input
                      type="text"
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onBlur={() => handleRenameSave(el.id, false)}
                      onKeyDown={(e) => e.key === 'Enter' && handleRenameSave(el.id, false)}
                      autoFocus
                      className="flex-1 text-sm bg-white dark:bg-neutral-800 text-neutral-800 dark:text-neutral-200 border border-indigo-300 dark:border-indigo-500 rounded px-1 py-0.5 outline-none w-full"
                    />
                  ) : (
                    <button
                      onClick={() => handlePanToElement(el.id)}
                      className="text-sm text-neutral-700 dark:text-neutral-300 truncate text-left flex-1"
                    >
                      {getElementName(el)}
                    </button>
                  )}
                </div>
                <div className="flex items-center opacity-0 group-hover/el:opacity-100 transition-opacity ml-1">
                  <button
                    onClick={() => handleRenameStart(el.id, getElementName(el))}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    title="Rename Element"
                  >
                    <Edit2 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => updateElement(board.id, el.id, { hidden: !el.hidden })}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors"
                    title={el.hidden ? 'Show Element' : 'Hide Element'}
                  >
                    {el.hidden ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  </button>
                  <button
                    onClick={() => deleteElement(board.id, el.id)}
                    className="p-1 text-neutral-400 dark:text-neutral-500 hover:text-red-500 dark:hover:text-red-400 transition-colors"
                    title="Delete Element"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}

        {filteredGroups.length === 0 && ungroupedElements.length === 0 && (
          <p className="text-sm text-neutral-500 dark:text-neutral-400 italic text-center mt-8">No elements found.</p>
        )}
      </div>
    </div>
  );
}
