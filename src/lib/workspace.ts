import {
  Board,
  CanvasElement,
  ElementType,
  ShapeType,
  Stroke,
  WorkspaceData,
} from '../types';

export const LOCAL_STORAGE_KEY = 'space-workspace-cache';

export const DEFAULT_WORKSPACE: WorkspaceData = {
  version: 1,
  boards: [],
  currentBoardId: null,
  theme: 'light',
  backgroundColor: '#f5f5f5',
  showClock: true,
  showSeconds: false,
};

const ELEMENT_TYPES: ElementType[] = ['text', 'todo', 'image', 'link', 'timer'];
const SHAPE_TYPES: ShapeType[] = ['freehand', 'rectangle', 'circle', 'line', 'arrow'];

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

const asNumber = (value: unknown, fallback = 0) =>
  typeof value === 'number' && Number.isFinite(value) ? value : fallback;

const asString = (value: unknown, fallback = '') =>
  typeof value === 'string' ? value : fallback;

const asBoolean = (value: unknown, fallback = false) =>
  typeof value === 'boolean' ? value : fallback;

const asShapeType = (value: unknown): ShapeType =>
  SHAPE_TYPES.includes(value as ShapeType) ? (value as ShapeType) : 'freehand';

const ensureArray = <T>(value: unknown, fallback: T[] = []): T[] =>
  Array.isArray(value) ? (value as T[]) : fallback;

const normalizeElement = (input: unknown): CanvasElement | null => {
  if (!isRecord(input) || !ELEMENT_TYPES.includes(input.type as ElementType)) {
    return null;
  }

  const base = {
    id: asString(input.id),
    type: input.type as ElementType,
    x: asNumber(input.x),
    y: asNumber(input.y),
    width: Math.max(80, asNumber(input.width, 280)),
    height: Math.max(50, asNumber(input.height, 100)),
    color: input.color ? asString(input.color) : undefined,
    name: input.name ? asString(input.name) : undefined,
    groupId: input.groupId ? asString(input.groupId) : undefined,
    fontSize: typeof input.fontSize === 'number' ? input.fontSize : undefined,
    note: input.note ? asString(input.note) : undefined,
    noteColor: input.noteColor ? asString(input.noteColor) : undefined,
    hidden: asBoolean(input.hidden),
  };

  switch (input.type) {
    case 'text':
      return {
        ...base,
        type: 'text',
        content: asString(input.content),
        fontWeight: input.fontWeight === 'bold' ? 'bold' : 'normal',
        fontStyle: input.fontStyle === 'italic' ? 'italic' : 'normal',
        textDecoration:
          input.textDecoration === 'underline' || input.textDecoration === 'line-through'
            ? input.textDecoration
            : 'none',
        textAlign:
          input.textAlign === 'center' || input.textAlign === 'right' ? input.textAlign : 'left',
      };
    case 'todo':
      return {
        ...base,
        type: 'todo',
        title: asString(input.title, 'To-Do List'),
        items: ensureArray<Record<string, unknown>>(input.items).map((item, index) => ({
          id: asString(item?.id, `item-${index}`),
          text: asString(item?.text),
          description: item?.description ? asString(item.description) : '',
          completed: asBoolean(item?.completed),
        })),
      };
    case 'image':
      return {
        ...base,
        type: 'image',
        url: asString(input.url),
      };
    case 'link':
      return {
        ...base,
        type: 'link',
        url: asString(input.url),
        title: asString(input.title, 'Link'),
      };
    case 'timer':
      return {
        ...base,
        type: 'timer',
        duration: Math.max(1, asNumber(input.duration, 300)),
        timeLeft: Math.max(0, asNumber(input.timeLeft, 300)),
        isRunning: asBoolean(input.isRunning),
        sound: input.sound === 'buzz' || input.sound === 'chime' ? input.sound : 'beep',
        volume: Math.min(Math.max(asNumber(input.volume, 0.5), 0), 1),
        startedAt: typeof input.startedAt === 'number' ? input.startedAt : undefined,
        endedAt: typeof input.endedAt === 'number' ? input.endedAt : undefined,
      };
    default:
      return null;
  }
};

const normalizeStroke = (input: unknown): Stroke | null => {
  if (!isRecord(input)) {
    return null;
  }

  const points = ensureArray<number>(input.points).filter((point) => typeof point === 'number');

  return {
    id: asString(input.id),
    points,
    color: asString(input.color, '#000000'),
    size: Math.max(1, asNumber(input.size, 3)),
    type: asShapeType(input.type),
    startX: typeof input.startX === 'number' ? input.startX : undefined,
    startY: typeof input.startY === 'number' ? input.startY : undefined,
    endX: typeof input.endX === 'number' ? input.endX : undefined,
    endY: typeof input.endY === 'number' ? input.endY : undefined,
    hidden: asBoolean(input.hidden),
    name: input.name ? asString(input.name) : undefined,
  };
};

export const normalizeBoard = (input: unknown): Board | null => {
  if (!isRecord(input)) {
    return null;
  }

  const elements = ensureArray(input.elements)
    .map(normalizeElement)
    .filter(Boolean) as CanvasElement[];

  return {
    id: asString(input.id),
    name: asString(input.name, 'Untitled Space'),
    elements,
    groups: ensureArray<Record<string, unknown>>(input.groups).map((group, index) => ({
      id: asString(group.id, `group-${index}`),
      name: asString(group.name, `Group ${index + 1}`),
      elementIds: ensureArray<string>(group.elementIds).filter((value) => typeof value === 'string'),
      hidden: asBoolean(group.hidden),
    })),
    strokes: ensureArray(input.strokes).map(normalizeStroke).filter(Boolean) as Stroke[],
    createdAt: asNumber(input.createdAt, Date.now()),
    updatedAt: asNumber(input.updatedAt, Date.now()),
  };
};

export const normalizeWorkspace = (input: unknown): WorkspaceData => {
  if (!isRecord(input)) {
    return DEFAULT_WORKSPACE;
  }

  const boards = ensureArray(input.boards).map(normalizeBoard).filter(Boolean) as Board[];

  return {
    version: asNumber(input.version, 1),
    boards,
    currentBoardId:
      typeof input.currentBoardId === 'string' && boards.some((board) => board.id === input.currentBoardId)
        ? input.currentBoardId
        : boards[0]?.id || null,
    theme: input.theme === 'dark' ? 'dark' : 'light',
    backgroundColor: asString(input.backgroundColor, DEFAULT_WORKSPACE.backgroundColor),
    showClock: asBoolean(input.showClock, DEFAULT_WORKSPACE.showClock),
    showSeconds: asBoolean(input.showSeconds, DEFAULT_WORKSPACE.showSeconds),
  };
};

export const isBoardExport = (input: unknown): input is Board => {
  if (!isRecord(input)) {
    return false;
  }
  return typeof input.id === 'string' && Array.isArray(input.elements);
};

export const createBoardExport = (board: Board): Board => ({
  ...normalizeBoard(board)!,
});

export const createWorkspaceExport = (workspace: WorkspaceData): WorkspaceData =>
  normalizeWorkspace(workspace);
