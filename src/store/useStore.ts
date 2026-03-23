import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { v4 as uuidv4 } from 'uuid';
import { Board, CanvasElement, Group, ShapeType, Stroke, WorkspaceData } from '../types';
import {
  DEFAULT_WORKSPACE,
  LOCAL_STORAGE_KEY,
  normalizeBoard,
  normalizeWorkspace,
} from '../lib/workspace';

interface BoardSnapshot {
  elements: CanvasElement[];
  strokes: Stroke[];
  groups: Group[];
}

interface AppState {
  boards: Board[];
  currentBoardId: string | null;
  setCurrentBoardId: (id: string | null) => void;
  createBoard: (name: string, importedBoard?: Board) => string;
  deleteBoard: (id: string) => void;
  updateBoard: (id: string, updates: Partial<Board>) => void;

  addElement: (boardId: string, element: CanvasElement) => void;
  updateElement: (boardId: string, elementId: string, updates: Partial<CanvasElement>) => void;
  deleteElement: (boardId: string, elementId: string) => void;

  addStroke: (boardId: string, stroke: Stroke) => void;
  updateStroke: (boardId: string, strokeId: string, updates: Partial<Stroke>) => void;
  deleteStroke: (boardId: string, strokeId: string) => void;
  clearStrokes: (boardId: string) => void;

  undoHistory: Record<string, BoardSnapshot[]>;
  redoHistory: Record<string, BoardSnapshot[]>;
  undo: (boardId: string) => void;
  redo: (boardId: string) => void;
  pushHistory: (boardId: string) => void;

  drawColor: string;
  drawSize: number;
  drawShape: ShapeType;
  setDrawColor: (color: string) => void;
  setDrawSize: (size: number) => void;
  setDrawShape: (shape: ShapeType) => void;

  selectedStrokeId: string | null;
  setSelectedStrokeId: (id: string | null) => void;
  clearStrokeSelection: () => void;

  selectedElementIds: string[];
  setSelectedElementIds: (ids: string[]) => void;
  toggleElementSelection: (id: string) => void;
  clearSelection: () => void;

  createGroup: (boardId: string, name: string, elementIds: string[]) => void;
  deleteGroup: (boardId: string, groupId: string) => void;
  updateGroup: (boardId: string, groupId: string, updates: Partial<Group>) => void;

  theme: 'light' | 'dark';
  backgroundColor: string;
  setTheme: (theme: 'light' | 'dark') => void;
  setBackgroundColor: (color: string) => void;

  showClock: boolean;
  showSeconds: boolean;
  toggleClock: () => void;
  toggleSeconds: () => void;

  isHydrated: boolean;
  replaceWorkspace: (workspace: WorkspaceData) => void;
}

const cloneSnapshot = (board: Pick<Board, 'elements' | 'strokes' | 'groups'>): BoardSnapshot => ({
  elements: board.elements.map((element) => ({
    ...element,
    ...(element.type === 'todo'
      ? {
          items: element.items.map((item) => ({ ...item })),
        }
      : {}),
  })) as CanvasElement[],
  strokes: board.strokes.map((stroke) => ({
    ...stroke,
    points: [...stroke.points],
  })),
  groups: (board.groups || []).map((group) => ({
    ...group,
    elementIds: [...group.elementIds],
  })),
});

const selectWorkspace = (state: AppState): WorkspaceData => ({
  version: 1,
  boards: state.boards.map((board) => {
    const snapshot = cloneSnapshot(board);
    return {
      ...board,
      elements: snapshot.elements,
      strokes: snapshot.strokes,
      groups: snapshot.groups,
    };
  }),
  currentBoardId: state.currentBoardId,
  theme: state.theme,
  backgroundColor: state.backgroundColor,
  showClock: state.showClock,
  showSeconds: state.showSeconds,
});

const parseCachedWorkspace = (): WorkspaceData | null => {
  if (typeof window === 'undefined') {
    return null;
  }

  try {
    const raw = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    return raw ? normalizeWorkspace(JSON.parse(raw)) : null;
  } catch {
    return null;
  }
};

const cacheWorkspace = (workspace: WorkspaceData) => {
  if (typeof window === 'undefined') {
    return;
  }

  try {
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(workspace));
  } catch {
    // Ignore cache errors and keep the in-memory store available.
  }
};

const loadWorkspace = async (): Promise<WorkspaceData> => {
  if (typeof window === 'undefined') {
    return DEFAULT_WORKSPACE;
  }

  try {
    const response = await fetch('./api/workspace', { cache: 'no-store' });
    if (!response.ok) {
      throw new Error(`load failed: ${response.status}`);
    }
    const workspace = normalizeWorkspace(await response.json());
    cacheWorkspace(workspace);
    return workspace;
  } catch {
    return parseCachedWorkspace() || DEFAULT_WORKSPACE;
  }
};

const saveWorkspace = async (workspace: WorkspaceData) => {
  cacheWorkspace(workspace);

  if (typeof window === 'undefined') {
    return;
  }

  try {
    const response = await fetch('./api/workspace', {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      keepalive: true,
      body: JSON.stringify(workspace),
    });
    if (!response.ok) {
      throw new Error(`save failed: ${response.status}`);
    }
  } catch {
    // Local cache already holds the last known state.
  }
};

const initialBoardState = (importedBoard?: Board, name?: string): Board => {
  if (importedBoard) {
    return normalizeBoard(importedBoard) || {
      ...importedBoard,
      groups: importedBoard.groups || [],
      strokes: importedBoard.strokes || [],
    };
  }

  return {
    id: uuidv4(),
    name: name || 'Untitled Space',
    elements: [],
    groups: [],
    strokes: [],
    createdAt: Date.now(),
    updatedAt: Date.now(),
  };
};

export const useStore = create<AppState>()(
  subscribeWithSelector((set, get) => ({
    boards: [],
    currentBoardId: null,
    selectedElementIds: [],
    theme: DEFAULT_WORKSPACE.theme,
    backgroundColor: DEFAULT_WORKSPACE.backgroundColor,
    showClock: DEFAULT_WORKSPACE.showClock,
    showSeconds: DEFAULT_WORKSPACE.showSeconds,
    drawColor: '#000000',
    drawSize: 3,
    drawShape: 'freehand',
    selectedStrokeId: null,
    undoHistory: {},
    redoHistory: {},
    isHydrated: false,

    replaceWorkspace: (workspace) =>
      set({
        boards: workspace.boards,
        currentBoardId: workspace.currentBoardId,
        theme: workspace.theme,
        backgroundColor: workspace.backgroundColor,
        showClock: workspace.showClock,
        showSeconds: workspace.showSeconds,
        undoHistory: {},
        redoHistory: {},
        selectedElementIds: [],
        selectedStrokeId: null,
        isHydrated: true,
      }),

    setTheme: (theme) => set({ theme }),
    setBackgroundColor: (color) => set({ backgroundColor: color }),
    toggleClock: () => set((state) => ({ showClock: !state.showClock })),
    toggleSeconds: () => set((state) => ({ showSeconds: !state.showSeconds })),
    setDrawColor: (color) => set({ drawColor: color }),
    setDrawSize: (size) => set({ drawSize: size }),
    setDrawShape: (shape) => set({ drawShape: shape }),
    setSelectedStrokeId: (id) => set({ selectedStrokeId: id }),
    clearStrokeSelection: () => set({ selectedStrokeId: null }),

    pushHistory: (boardId) =>
      set((state) => {
        const board = state.boards.find((item) => item.id === boardId);
        if (!board) {
          return state;
        }

        const snapshot = cloneSnapshot(board);
        const currentUndo = state.undoHistory[boardId] || [];
        return {
          undoHistory: {
            ...state.undoHistory,
            [boardId]: [...currentUndo, snapshot].slice(-40),
          },
          redoHistory: {
            ...state.redoHistory,
            [boardId]: [],
          },
        };
      }),

    undo: (boardId) =>
      set((state) => {
        const undoStack = state.undoHistory[boardId] || [];
        if (undoStack.length === 0) {
          return state;
        }

        const currentBoard = state.boards.find((board) => board.id === boardId);
        if (!currentBoard) {
          return state;
        }

        const newUndoStack = [...undoStack];
        const previousState = newUndoStack.pop()!;
        const redoStack = state.redoHistory[boardId] || [];
        const currentState = cloneSnapshot(currentBoard);

        return {
          boards: state.boards.map((board) =>
            board.id === boardId ? { ...board, ...cloneSnapshot(previousState), updatedAt: Date.now() } : board,
          ),
          undoHistory: { ...state.undoHistory, [boardId]: newUndoStack },
          redoHistory: { ...state.redoHistory, [boardId]: [...redoStack, currentState] },
        };
      }),

    redo: (boardId) =>
      set((state) => {
        const redoStack = state.redoHistory[boardId] || [];
        if (redoStack.length === 0) {
          return state;
        }

        const currentBoard = state.boards.find((board) => board.id === boardId);
        if (!currentBoard) {
          return state;
        }

        const newRedoStack = [...redoStack];
        const nextState = newRedoStack.pop()!;
        const undoStack = state.undoHistory[boardId] || [];
        const currentState = cloneSnapshot(currentBoard);

        return {
          boards: state.boards.map((board) =>
            board.id === boardId ? { ...board, ...cloneSnapshot(nextState), updatedAt: Date.now() } : board,
          ),
          undoHistory: { ...state.undoHistory, [boardId]: [...undoStack, currentState] },
          redoHistory: { ...state.redoHistory, [boardId]: newRedoStack },
        };
      }),

    setCurrentBoardId: (id) =>
      set({ currentBoardId: id, selectedElementIds: [], selectedStrokeId: null }),

    createBoard: (name, importedBoard) => {
      const newBoard = initialBoardState(importedBoard, name.trim() || 'Untitled Space');
      set((state) => ({
        boards: [...state.boards, newBoard],
        currentBoardId: newBoard.id,
        selectedElementIds: [],
      }));
      return newBoard.id;
    },

    deleteBoard: (id) =>
      set((state) => {
        const nextBoards = state.boards.filter((board) => board.id !== id);
        return {
          boards: nextBoards,
          currentBoardId:
            state.currentBoardId === id ? (nextBoards[0]?.id || null) : state.currentBoardId,
          selectedElementIds: state.currentBoardId === id ? [] : state.selectedElementIds,
          selectedStrokeId: state.currentBoardId === id ? null : state.selectedStrokeId,
        };
      }),

    updateBoard: (id, updates) =>
      set((state) => ({
        boards: state.boards.map((board) =>
          board.id === id ? { ...board, ...updates, updatedAt: Date.now() } : board,
        ),
      })),

    addElement: (boardId, element) =>
      set((state) => {
        state.pushHistory(boardId);
        return {
          boards: state.boards.map((board) =>
            board.id === boardId
              ? { ...board, elements: [...board.elements, element], updatedAt: Date.now() }
              : board,
          ),
        };
      }),

    updateElement: (boardId, elementId, updates) =>
      set((state) => ({
        boards: state.boards.map((board) =>
          board.id === boardId
            ? {
                ...board,
                elements: board.elements.map((element) =>
                  element.id === elementId ? ({ ...element, ...updates } as CanvasElement) : element,
                ),
                updatedAt: Date.now(),
              }
            : board,
        ),
      })),

    deleteElement: (boardId, elementId) =>
      set((state) => {
        state.pushHistory(boardId);
        return {
          boards: state.boards.map((board) =>
            board.id === boardId
              ? {
                  ...board,
                  elements: board.elements.filter((element) => element.id !== elementId),
                  groups: (board.groups || [])
                    .map((group) => ({
                      ...group,
                      elementIds: group.elementIds.filter((id) => id !== elementId),
                    }))
                    .filter((group) => group.elementIds.length > 0),
                  updatedAt: Date.now(),
                }
              : board,
          ),
          selectedElementIds: state.selectedElementIds.filter((id) => id !== elementId),
        };
      }),

    addStroke: (boardId, stroke) =>
      set((state) => {
        state.pushHistory(boardId);
        return {
          boards: state.boards.map((board) =>
            board.id === boardId
              ? { ...board, strokes: [...board.strokes, stroke], updatedAt: Date.now() }
              : board,
          ),
        };
      }),

    updateStroke: (boardId, strokeId, updates) =>
      set((state) => ({
        boards: state.boards.map((board) =>
          board.id === boardId
            ? {
                ...board,
                strokes: board.strokes.map((stroke) =>
                  stroke.id === strokeId
                    ? {
                        ...stroke,
                        ...updates,
                        points: updates.points ? [...updates.points] : stroke.points,
                      }
                    : stroke,
                ),
                updatedAt: Date.now(),
              }
            : board,
        ),
      })),

    deleteStroke: (boardId, strokeId) =>
      set((state) => {
        state.pushHistory(boardId);
        return {
          boards: state.boards.map((board) =>
            board.id === boardId
              ? {
                  ...board,
                  strokes: board.strokes.filter((stroke) => stroke.id !== strokeId),
                  updatedAt: Date.now(),
                }
              : board,
          ),
          selectedStrokeId: state.selectedStrokeId === strokeId ? null : state.selectedStrokeId,
        };
      }),

    clearStrokes: (boardId) =>
      set((state) => {
        state.pushHistory(boardId);
        return {
          boards: state.boards.map((board) =>
            board.id === boardId ? { ...board, strokes: [], updatedAt: Date.now() } : board,
          ),
        };
      }),

    setSelectedElementIds: (ids) => set({ selectedElementIds: ids }),

    toggleElementSelection: (id) =>
      set((state) => ({
        selectedElementIds: state.selectedElementIds.includes(id)
          ? state.selectedElementIds.filter((elementId) => elementId !== id)
          : [...state.selectedElementIds, id],
      })),

    clearSelection: () => set({ selectedElementIds: [] }),

    createGroup: (boardId, name, elementIds) =>
      set((state) => {
        state.pushHistory(boardId);
        const groupId = uuidv4();
        return {
          boards: state.boards.map((board) =>
            board.id === boardId
              ? {
                  ...board,
                  groups: [...(board.groups || []), { id: groupId, name, elementIds, hidden: false }],
                  elements: board.elements.map((element) =>
                    elementIds.includes(element.id) ? { ...element, groupId } : element,
                  ),
                  updatedAt: Date.now(),
                }
              : board,
          ),
          selectedElementIds: [],
        };
      }),

    deleteGroup: (boardId, groupId) =>
      set((state) => {
        state.pushHistory(boardId);
        return {
          boards: state.boards.map((board) =>
            board.id === boardId
              ? {
                  ...board,
                  groups: (board.groups || []).filter((group) => group.id !== groupId),
                  elements: board.elements.map((element) =>
                    element.groupId === groupId ? { ...element, groupId: undefined } : element,
                  ),
                  updatedAt: Date.now(),
                }
              : board,
          ),
        };
      }),

    updateGroup: (boardId, groupId, updates) =>
      set((state) => {
        state.pushHistory(boardId);
        return {
          boards: state.boards.map((board) =>
            board.id === boardId
              ? {
                  ...board,
                  groups: (board.groups || []).map((group) =>
                    group.id === groupId ? { ...group, ...updates } : group,
                  ),
                  updatedAt: Date.now(),
                }
              : board,
          ),
        };
      }),
  })),
);

let hasInitializedWorkspace = false;
let saveTimeout: number | undefined;
let lastPersistedSnapshot = '';
let pendingSnapshot = '';
let isSavingWorkspace = false;
let hasRegisteredLifecycleHandlers = false;

const serializeWorkspace = (workspace: WorkspaceData) => JSON.stringify(workspace);

const flushWorkspaceSave = async () => {
  if (isSavingWorkspace || !pendingSnapshot || pendingSnapshot === lastPersistedSnapshot) {
    return;
  }

  isSavingWorkspace = true;
  const snapshotToSave = pendingSnapshot;

  try {
    await saveWorkspace(JSON.parse(snapshotToSave) as WorkspaceData);
    lastPersistedSnapshot = snapshotToSave;
  } finally {
    isSavingWorkspace = false;
    if (pendingSnapshot && pendingSnapshot !== lastPersistedSnapshot) {
      void flushWorkspaceSave();
    }
  }
};

const registerLifecycleFlush = () => {
  if (hasRegisteredLifecycleHandlers || typeof window === 'undefined') {
    return;
  }

  hasRegisteredLifecycleHandlers = true;

  const flushIfDirty = () => {
    if (saveTimeout) {
      window.clearTimeout(saveTimeout);
      saveTimeout = undefined;
    }
    void flushWorkspaceSave();
  };

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      flushIfDirty();
    }
  });

  window.addEventListener('pagehide', flushIfDirty);
};

export const initializeWorkspacePersistence = async () => {
  if (hasInitializedWorkspace || typeof window === 'undefined') {
    return;
  }

  hasInitializedWorkspace = true;

  const workspace = await loadWorkspace();
  lastPersistedSnapshot = serializeWorkspace(workspace);
  pendingSnapshot = lastPersistedSnapshot;
  useStore.getState().replaceWorkspace(workspace);
  registerLifecycleFlush();

  useStore.subscribe(selectWorkspace, (nextWorkspace) => {
    if (!useStore.getState().isHydrated) {
      return;
    }

    const nextSnapshot = serializeWorkspace(nextWorkspace);
    if (nextSnapshot === lastPersistedSnapshot) {
      pendingSnapshot = nextSnapshot;
      return;
    }

    pendingSnapshot = nextSnapshot;
    cacheWorkspace(nextWorkspace);

    if (saveTimeout) {
      window.clearTimeout(saveTimeout);
    }

    saveTimeout = window.setTimeout(() => {
      void flushWorkspaceSave();
    }, 1200);
  });
};
