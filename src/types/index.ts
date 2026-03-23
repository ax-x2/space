export type ElementType = 'text' | 'todo' | 'image' | 'link' | 'timer';

export interface BaseElement {
  id: string;
  type: ElementType;
  x: number;
  y: number;
  width: number;
  height: number;
  color?: string;
  name?: string;
  groupId?: string;
  fontSize?: number;
  note?: string;
  noteColor?: string;
  hidden?: boolean;
}

export interface TextElement extends BaseElement {
  type: 'text';
  content: string;
  fontWeight?: 'normal' | 'bold';
  fontStyle?: 'normal' | 'italic';
  textDecoration?: 'none' | 'underline' | 'line-through';
  textAlign?: 'left' | 'center' | 'right';
}

export interface TodoItem {
  id: string;
  text: string;
  description?: string;
  completed: boolean;
}

export interface TodoElement extends BaseElement {
  type: 'todo';
  title: string;
  items: TodoItem[];
}

export interface ImageElement extends BaseElement {
  type: 'image';
  url: string;
}

export interface LinkElement extends BaseElement {
  type: 'link';
  url: string;
  title: string;
}

export interface TimerElement extends BaseElement {
  type: 'timer';
  duration: number;
  timeLeft: number;
  isRunning: boolean;
  sound: 'beep' | 'buzz' | 'chime';
  volume: number;
  startedAt?: number;
  endedAt?: number;
}

export type CanvasElement = TextElement | TodoElement | ImageElement | LinkElement | TimerElement;

export type ShapeType = 'freehand' | 'rectangle' | 'circle' | 'line' | 'arrow';

export interface Stroke {
  id: string;
  points: number[];
  color: string;
  size: number;
  type?: ShapeType;
  startX?: number;
  startY?: number;
  endX?: number;
  endY?: number;
  hidden?: boolean;
  name?: string;
}

export interface Group {
  id: string;
  name: string;
  elementIds: string[];
  hidden?: boolean;
}

export interface Board {
  id: string;
  name: string;
  elements: CanvasElement[];
  groups: Group[];
  strokes: Stroke[];
  createdAt: number;
  updatedAt: number;
}

export interface WorkspaceData {
  version: number;
  boards: Board[];
  currentBoardId: string | null;
  theme: 'light' | 'dark';
  backgroundColor: string;
  showClock: boolean;
  showSeconds: boolean;
}
