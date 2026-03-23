import { Stroke } from '../types';

export interface StrokeBounds {
  x: number;
  y: number;
  width: number;
  height: number;
}

const clampSize = (value: number) => Math.max(value, 1);

const pairPoints = (stroke: Stroke) => {
  const points: Array<{ x: number; y: number }> = [];

  if (
    typeof stroke.startX === 'number' &&
    typeof stroke.startY === 'number' &&
    typeof stroke.endX === 'number' &&
    typeof stroke.endY === 'number'
  ) {
    points.push(
      { x: stroke.startX, y: stroke.startY },
      { x: stroke.endX, y: stroke.endY },
    );
  }

  for (let index = 0; index < stroke.points.length; index += 2) {
    points.push({ x: stroke.points[index], y: stroke.points[index + 1] });
  }

  return points;
};

export const getStrokeBounds = (stroke: Stroke): StrokeBounds => {
  const points = pairPoints(stroke);
  if (points.length === 0) {
    return { x: 0, y: 0, width: 1, height: 1 };
  }

  const xs = points.map((point) => point.x);
  const ys = points.map((point) => point.y);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);

  return {
    x: minX,
    y: minY,
    width: clampSize(maxX - minX),
    height: clampSize(maxY - minY),
  };
};

const translatePointArray = (points: number[], dx: number, dy: number) =>
  points.map((value, index) => value + (index % 2 === 0 ? dx : dy));

export const translateStroke = (stroke: Stroke, dx: number, dy: number): Stroke => ({
  ...stroke,
  points: translatePointArray(stroke.points, dx, dy),
  startX: typeof stroke.startX === 'number' ? stroke.startX + dx : undefined,
  startY: typeof stroke.startY === 'number' ? stroke.startY + dy : undefined,
  endX: typeof stroke.endX === 'number' ? stroke.endX + dx : undefined,
  endY: typeof stroke.endY === 'number' ? stroke.endY + dy : undefined,
});

const scaleCoordinate = (value: number, origin: number, scale: number) =>
  origin + (value - origin) * scale;

export const resizeStroke = (
  stroke: Stroke,
  bounds: StrokeBounds,
  scaleX: number,
  scaleY: number,
): Stroke => ({
  ...stroke,
  points: stroke.points.map((value, index) =>
    index % 2 === 0
      ? scaleCoordinate(value, bounds.x, scaleX)
      : scaleCoordinate(value, bounds.y, scaleY),
  ),
  startX: typeof stroke.startX === 'number' ? scaleCoordinate(stroke.startX, bounds.x, scaleX) : undefined,
  startY: typeof stroke.startY === 'number' ? scaleCoordinate(stroke.startY, bounds.y, scaleY) : undefined,
  endX: typeof stroke.endX === 'number' ? scaleCoordinate(stroke.endX, bounds.x, scaleX) : undefined,
  endY: typeof stroke.endY === 'number' ? scaleCoordinate(stroke.endY, bounds.y, scaleY) : undefined,
});

const distanceToSegment = (
  px: number,
  py: number,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
) => {
  const dx = x2 - x1;
  const dy = y2 - y1;

  if (dx === 0 && dy === 0) {
    return Math.hypot(px - x1, py - y1);
  }

  const t = Math.max(0, Math.min(1, ((px - x1) * dx + (py - y1) * dy) / (dx * dx + dy * dy)));
  const nearestX = x1 + t * dx;
  const nearestY = y1 + t * dy;
  return Math.hypot(px - nearestX, py - nearestY);
};

const pointInBounds = (x: number, y: number, bounds: StrokeBounds, tolerance: number) =>
  x >= bounds.x - tolerance &&
  x <= bounds.x + bounds.width + tolerance &&
  y >= bounds.y - tolerance &&
  y <= bounds.y + bounds.height + tolerance;

export const hitTestStroke = (stroke: Stroke, x: number, y: number, tolerance: number) => {
  if (stroke.hidden) {
    return false;
  }

  const type = stroke.type || 'freehand';
  const bounds = getStrokeBounds(stroke);

  if (type === 'rectangle') {
    if (!pointInBounds(x, y, bounds, tolerance)) {
      return false;
    }

    const right = bounds.x + bounds.width;
    const bottom = bounds.y + bounds.height;
    return (
      Math.abs(x - bounds.x) <= tolerance ||
      Math.abs(x - right) <= tolerance ||
      Math.abs(y - bounds.y) <= tolerance ||
      Math.abs(y - bottom) <= tolerance
    );
  }

  if (type === 'circle') {
    const cx = bounds.x + bounds.width / 2;
    const cy = bounds.y + bounds.height / 2;
    const rx = Math.max(bounds.width / 2, 1);
    const ry = Math.max(bounds.height / 2, 1);
    const distance =
      ((x - cx) * (x - cx)) / (rx * rx) + ((y - cy) * (y - cy)) / (ry * ry);
    return Math.abs(distance - 1) <= Math.max(0.18, tolerance / Math.max(rx, ry));
  }

  if (
    (type === 'line' || type === 'arrow') &&
    typeof stroke.startX === 'number' &&
    typeof stroke.startY === 'number' &&
    typeof stroke.endX === 'number' &&
    typeof stroke.endY === 'number'
  ) {
    return (
      distanceToSegment(x, y, stroke.startX, stroke.startY, stroke.endX, stroke.endY) <= tolerance
    );
  }

  for (let index = 0; index < stroke.points.length - 2; index += 2) {
    if (
      distanceToSegment(
        x,
        y,
        stroke.points[index],
        stroke.points[index + 1],
        stroke.points[index + 2],
        stroke.points[index + 3],
      ) <= tolerance
    ) {
      return true;
    }
  }

  return false;
};
