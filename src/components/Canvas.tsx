import React, { useEffect, useRef, useState } from 'react';
import { useStore } from '../store/useStore';
import { Board, CanvasElement, Stroke } from '../types';
import { v4 as uuidv4 } from 'uuid';
import TextElementComponent from './elements/TextElement';
import TodoElementComponent from './elements/TodoElement';
import ImageElementComponent from './elements/ImageElement';
import LinkElementComponent from './elements/LinkElement';
import TimerElementComponent from './elements/TimerElement';
import { getStrokeBounds, hitTestStroke, resizeStroke, translateStroke } from '../lib/strokes';

interface CanvasProps {
  board: Board;
  tool: string;
  setTool: (tool: string) => void;
}

interface StrokeDragState {
  strokeId: string;
  lastX: number;
  lastY: number;
}

interface StrokeResizeState {
  strokeId: string;
  originStroke: Stroke;
  originBounds: ReturnType<typeof getStrokeBounds>;
}

export default function Canvas({ board, tool, setTool }: CanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const {
    addElement,
    addStroke,
    updateStroke,
    deleteStroke,
    clearSelection,
    clearStrokeSelection,
    setSelectedElementIds,
    selectedStrokeId,
    setSelectedStrokeId,
    drawColor,
    drawSize,
    drawShape,
    pushHistory,
  } = useStore();

  const [transform, setTransform] = useState({ x: 0, y: 0, scale: 1 });
  const transformRef = useRef(transform);
  transformRef.current = transform;

  const [isPanning, setIsPanning] = useState(false);
  const [isDrawing, setIsDrawing] = useState(false);
  const [isErasing, setIsErasing] = useState(false);
  const [currentStroke, setCurrentStroke] = useState<Stroke | null>(null);
  const [selectionRect, setSelectionRect] = useState<{
    startX: number;
    startY: number;
    currentX: number;
    currentY: number;
  } | null>(null);
  const [creatingElementId, setCreatingElementId] = useState<string | null>(null);
  const [creatingElementStart, setCreatingElementStart] = useState<{ x: number; y: number } | null>(null);
  const [draggingStroke, setDraggingStroke] = useState<StrokeDragState | null>(null);
  const [resizingStroke, setResizingStroke] = useState<StrokeResizeState | null>(null);

  const visibleStrokes = board.strokes.filter((stroke) => !stroke.hidden);
  const selectedStroke = board.strokes.find((stroke) => stroke.id === selectedStrokeId) || null;
  const selectedStrokeBounds = selectedStroke ? getStrokeBounds(selectedStroke) : null;

  useEffect(() => {
    const container = containerRef.current;
    if (!container) {
      return;
    }

    const handleWheel = (event: WheelEvent) => {
      event.preventDefault();
      const current = transformRef.current;
      const zoomSensitivity = 0.002;
      const delta = -event.deltaY * zoomSensitivity;
      const newScale = Math.min(Math.max(0.05, current.scale * Math.exp(delta)), 10);

      const rect = container.getBoundingClientRect();
      const mouseX = event.clientX - rect.left;
      const mouseY = event.clientY - rect.top;
      const scaleRatio = newScale / current.scale;

      setTransform({
        x: mouseX - (mouseX - current.x) * scaleRatio,
        y: mouseY - (mouseY - current.y) * scaleRatio,
        scale: newScale,
      });
    };

    container.addEventListener('wheel', handleWheel, { passive: false });
    return () => container.removeEventListener('wheel', handleWheel);
  }, []);

  useEffect(() => {
    const handlePanToElement = (event: CustomEvent<{ id: string }>) => {
      const element = board.elements.find((item) => item.id === event.detail.id);
      if (element && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const current = transformRef.current;
        setTransform({
          x: rect.width / 2 - (element.x + element.width / 2) * current.scale,
          y: rect.height / 2 - (element.y + element.height / 2) * current.scale,
          scale: current.scale,
        });
      }
    };

    window.addEventListener('pan-to-element', handlePanToElement as EventListener);
    return () => window.removeEventListener('pan-to-element', handlePanToElement as EventListener);
  }, [board.elements]);

  const screenToCanvas = (clientX: number, clientY: number) => {
    const rect = containerRef.current!.getBoundingClientRect();
    return {
      x: (clientX - rect.left - transform.x) / transform.scale,
      y: (clientY - rect.top - transform.y) / transform.scale,
    };
  };

  const getStrokeAtPoint = (x: number, y: number) => {
    const tolerance = Math.max(8 / transform.scale, 4);
    for (let index = visibleStrokes.length - 1; index >= 0; index -= 1) {
      const stroke = visibleStrokes[index];
      if (hitTestStroke(stroke, x, y, tolerance)) {
        return stroke;
      }
    }
    return null;
  };

  const startStrokeDrag = (
    event: React.PointerEvent,
    stroke: Stroke,
    canvasPoint: { x: number; y: number },
  ) => {
    pushHistory(board.id);
    setSelectedStrokeId(stroke.id);
    setSelectedElementIds([]);
    setDraggingStroke({ strokeId: stroke.id, lastX: canvasPoint.x, lastY: canvasPoint.y });
    event.currentTarget.setPointerCapture(event.pointerId);
  };

  const eraseStrokes = (clientX: number, clientY: number) => {
    const { x, y } = screenToCanvas(clientX, clientY);
    const eraseRadius = 10 / transform.scale;

    visibleStrokes.forEach((stroke) => {
      if (hitTestStroke(stroke, x, y, eraseRadius)) {
        deleteStroke(board.id, stroke.id);
      }
    });
  };

  const handlePointerDown = (event: React.PointerEvent) => {
    const canvasPoint = screenToCanvas(event.clientX, event.clientY);

    if (event.button === 1 || tool === 'pan') {
      setIsPanning(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    if (tool === 'select' && event.button === 0) {
      const hitStroke = getStrokeAtPoint(canvasPoint.x, canvasPoint.y);
      if (hitStroke) {
        event.stopPropagation();
        startStrokeDrag(event, hitStroke, canvasPoint);
        return;
      }

      clearSelection();
      clearStrokeSelection();
      setIsPanning(true);
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    if (tool === 'group' && event.button === 0) {
      clearSelection();
      clearStrokeSelection();
      setSelectionRect({
        startX: canvasPoint.x,
        startY: canvasPoint.y,
        currentX: canvasPoint.x,
        currentY: canvasPoint.y,
      });
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    if (tool === 'draw' && event.button === 0) {
      clearStrokeSelection();
      setIsDrawing(true);
      setCurrentStroke({
        id: uuidv4(),
        points: [canvasPoint.x, canvasPoint.y],
        color: drawColor,
        size: drawSize / transform.scale,
        type: drawShape,
        startX: canvasPoint.x,
        startY: canvasPoint.y,
        endX: canvasPoint.x,
        endY: canvasPoint.y,
      });
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    if (tool === 'eraser' && event.button === 0) {
      clearStrokeSelection();
      setIsErasing(true);
      eraseStrokes(event.clientX, event.clientY);
      event.currentTarget.setPointerCapture(event.pointerId);
      return;
    }

    if (tool !== 'select' && tool !== 'pan' && event.button === 0) {
      clearStrokeSelection();
      const id = uuidv4();
      let newElement: CanvasElement | null = null;

      switch (tool) {
        case 'text':
          newElement = { id, type: 'text', x: canvasPoint.x, y: canvasPoint.y, width: 320, height: 180, content: '' };
          break;
        case 'todo':
          newElement = { id, type: 'todo', x: canvasPoint.x, y: canvasPoint.y, width: 320, height: 220, title: 'To-Do List', items: [] };
          break;
        case 'image':
          newElement = { id, type: 'image', x: canvasPoint.x, y: canvasPoint.y, width: 400, height: 300, url: '' };
          break;
        case 'link':
          newElement = { id, type: 'link', x: canvasPoint.x, y: canvasPoint.y, width: 320, height: 120, url: '', title: 'New Link' };
          break;
        case 'timer':
          newElement = { id, type: 'timer', x: canvasPoint.x, y: canvasPoint.y, width: 240, height: 160, duration: 300, timeLeft: 300, isRunning: false, sound: 'beep', volume: 0.5 };
          break;
      }

      if (newElement) {
        addElement(board.id, newElement);
        setCreatingElementId(id);
        setCreatingElementStart(canvasPoint);
        event.currentTarget.setPointerCapture(event.pointerId);
      }
    }
  };

  const handlePointerMove = (event: React.PointerEvent) => {
    const canvasPoint = screenToCanvas(event.clientX, event.clientY);

    if (draggingStroke) {
      const stroke = board.strokes.find((item) => item.id === draggingStroke.strokeId);
      if (stroke) {
        const dx = canvasPoint.x - draggingStroke.lastX;
        const dy = canvasPoint.y - draggingStroke.lastY;
        updateStroke(board.id, stroke.id, translateStroke(stroke, dx, dy));
        setDraggingStroke({ ...draggingStroke, lastX: canvasPoint.x, lastY: canvasPoint.y });
      }
      return;
    }

    if (resizingStroke) {
      const { originBounds, originStroke } = resizingStroke;
      const newWidth = Math.max(20, canvasPoint.x - originBounds.x);
      const newHeight = Math.max(20, canvasPoint.y - originBounds.y);
      const scaleX = newWidth / Math.max(originBounds.width, 1);
      const scaleY = newHeight / Math.max(originBounds.height, 1);
      updateStroke(board.id, resizingStroke.strokeId, resizeStroke(originStroke, originBounds, scaleX, scaleY));
      return;
    }

    if (isPanning) {
      setTransform((previous) => ({
        ...previous,
        x: previous.x + event.movementX,
        y: previous.y + event.movementY,
      }));
      return;
    }

    if (isDrawing && currentStroke) {
      setCurrentStroke((previous) => {
        if (!previous) {
          return null;
        }
        if (previous.type === 'freehand') {
          return { ...previous, points: [...previous.points, canvasPoint.x, canvasPoint.y] };
        }
        return { ...previous, endX: canvasPoint.x, endY: canvasPoint.y };
      });
      return;
    }

    if (selectionRect) {
      setSelectionRect({ ...selectionRect, currentX: canvasPoint.x, currentY: canvasPoint.y });
      return;
    }

    if (creatingElementId && creatingElementStart) {
      const width = Math.max(80, Math.abs(canvasPoint.x - creatingElementStart.x));
      const height = Math.max(60, Math.abs(canvasPoint.y - creatingElementStart.y));
      const newX = Math.min(canvasPoint.x, creatingElementStart.x);
      const newY = Math.min(canvasPoint.y, creatingElementStart.y);
      useStore.getState().updateElement(board.id, creatingElementId, { x: newX, y: newY, width, height });
      return;
    }

    if (isErasing) {
      eraseStrokes(event.clientX, event.clientY);
    }
  };

  const handlePointerUp = (event: React.PointerEvent) => {
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }

    if (draggingStroke) {
      setDraggingStroke(null);
      return;
    }

    if (resizingStroke) {
      setResizingStroke(null);
      return;
    }

    if (isPanning) {
      setIsPanning(false);
      return;
    }

    if (isDrawing && currentStroke) {
      setIsDrawing(false);
      addStroke(board.id, currentStroke);
      setCurrentStroke(null);
      return;
    }

    if (selectionRect) {
      const minX = Math.min(selectionRect.startX, selectionRect.currentX);
      const maxX = Math.max(selectionRect.startX, selectionRect.currentX);
      const minY = Math.min(selectionRect.startY, selectionRect.currentY);
      const maxY = Math.max(selectionRect.startY, selectionRect.currentY);

      const selectedIds = board.elements
        .filter((element) => element.x < maxX && element.x + element.width > minX && element.y < maxY && element.y + element.height > minY)
        .map((element) => element.id);

      if (selectedIds.length > 0) {
        setSelectedElementIds(selectedIds);
      }

      clearStrokeSelection();
      setSelectionRect(null);
      setTool('select');
      return;
    }

    if (creatingElementId) {
      setCreatingElementId(null);
      setCreatingElementStart(null);
      setTool('select');
      return;
    }

    if (isErasing) {
      setIsErasing(false);
    }
  };

  const renderArrowHead = (stroke: Stroke) => {
    if (
      typeof stroke.startX !== 'number' ||
      typeof stroke.startY !== 'number' ||
      typeof stroke.endX !== 'number' ||
      typeof stroke.endY !== 'number'
    ) {
      return null;
    }

    const angle = Math.atan2(stroke.endY - stroke.startY, stroke.endX - stroke.startX);
    const arrowLength = Math.max(12, stroke.size * 4);
    const arrowAngle = Math.PI / 7;

    const x1 = stroke.endX - arrowLength * Math.cos(angle - arrowAngle);
    const y1 = stroke.endY - arrowLength * Math.sin(angle - arrowAngle);
    const x2 = stroke.endX - arrowLength * Math.cos(angle + arrowAngle);
    const y2 = stroke.endY - arrowLength * Math.sin(angle + arrowAngle);

    return (
      <polyline
        points={`${x1},${y1} ${stroke.endX},${stroke.endY} ${x2},${y2}`}
        stroke={stroke.color}
        strokeWidth={stroke.size}
        fill="none"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    );
  };

  const renderStroke = (stroke: Stroke) => {
    if (stroke.hidden) {
      return null;
    }

    if (stroke.type === 'rectangle' && stroke.startX !== undefined && stroke.endX !== undefined) {
      const minX = Math.min(stroke.startX, stroke.endX);
      const minY = Math.min(stroke.startY!, stroke.endY!);
      const width = Math.abs(stroke.endX - stroke.startX);
      const height = Math.abs(stroke.endY! - stroke.startY!);
      return <rect key={stroke.id} x={minX} y={minY} width={width} height={height} stroke={stroke.color} strokeWidth={stroke.size} fill="none" />;
    }

    if (stroke.type === 'circle' && stroke.startX !== undefined && stroke.endX !== undefined) {
      const cx = (stroke.startX + stroke.endX) / 2;
      const cy = (stroke.startY! + stroke.endY!) / 2;
      const rx = Math.abs(stroke.endX - stroke.startX) / 2;
      const ry = Math.abs(stroke.endY! - stroke.startY!) / 2;
      return <ellipse key={stroke.id} cx={cx} cy={cy} rx={rx} ry={ry} stroke={stroke.color} strokeWidth={stroke.size} fill="none" />;
    }

    if ((stroke.type === 'line' || stroke.type === 'arrow') && stroke.startX !== undefined && stroke.endX !== undefined) {
      return (
        <g key={stroke.id}>
          <line
            x1={stroke.startX}
            y1={stroke.startY!}
            x2={stroke.endX}
            y2={stroke.endY!}
            stroke={stroke.color}
            strokeWidth={stroke.size}
            strokeLinecap="round"
          />
          {stroke.type === 'arrow' && renderArrowHead(stroke)}
        </g>
      );
    }

    if (stroke.points.length < 2) {
      return null;
    }

    const pathData = stroke.points.reduce((path, point, index) => {
      if (index % 2 === 0) {
        return `${path}${index === 0 ? 'M' : 'L'} ${point} `;
      }
      return `${path}${point} `;
    }, '');

    return <path key={stroke.id} d={pathData} stroke={stroke.color} strokeWidth={stroke.size} fill="none" strokeLinecap="round" strokeLinejoin="round" />;
  };

  const visibleElements = board.elements.filter((element) => {
    if (element.hidden) {
      return false;
    }
    if (!element.groupId) {
      return true;
    }
    const group = (board.groups || []).find((item) => item.id === element.groupId);
    return group ? !group.hidden : true;
  });

  return (
    <div
      ref={containerRef}
      className={`w-full h-full overflow-hidden touch-none ${
        tool === 'pan' || isPanning
          ? 'cursor-grab active:cursor-grabbing'
          : tool === 'draw' || tool === 'group'
            ? 'cursor-crosshair'
            : tool === 'eraser'
              ? 'cursor-cell'
              : selectedStroke
                ? 'cursor-move'
                : 'cursor-default'
      }`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerLeave={handlePointerUp}
    >
      <div
        className="absolute top-0 left-0 origin-top-left"
        style={{
          transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
        }}
      >
        <svg className="absolute top-0 left-0 overflow-visible pointer-events-none">
          {visibleStrokes.map(renderStroke)}
          {currentStroke && renderStroke(currentStroke)}
        </svg>

        {visibleElements.map((element) => {
          switch (element.type) {
            case 'text':
              return <TextElementComponent key={element.id} element={element} boardId={board.id} scale={transform.scale} />;
            case 'todo':
              return <TodoElementComponent key={element.id} element={element} boardId={board.id} scale={transform.scale} />;
            case 'image':
              return <ImageElementComponent key={element.id} element={element} boardId={board.id} scale={transform.scale} />;
            case 'link':
              return <LinkElementComponent key={element.id} element={element} boardId={board.id} scale={transform.scale} />;
            case 'timer':
              return <TimerElementComponent key={element.id} element={element} boardId={board.id} scale={transform.scale} />;
            default:
              return null;
          }
        })}

        {selectedStroke && selectedStrokeBounds && !selectedStroke.hidden && (
          <>
            <div
              className="absolute border-2 border-indigo-500/80 bg-indigo-500/5 rounded-sm"
              style={{
                left: selectedStrokeBounds.x - 8 / transform.scale,
                top: selectedStrokeBounds.y - 8 / transform.scale,
                width: selectedStrokeBounds.width + 16 / transform.scale,
                height: selectedStrokeBounds.height + 16 / transform.scale,
                pointerEvents: 'none',
              }}
            />
            <div
              className="absolute rounded-full border-2 border-indigo-500 bg-white shadow-sm"
              style={{
                width: 14 / transform.scale,
                height: 14 / transform.scale,
                left: selectedStrokeBounds.x + selectedStrokeBounds.width - 7 / transform.scale,
                top: selectedStrokeBounds.y + selectedStrokeBounds.height - 7 / transform.scale,
              }}
              onPointerDown={(event) => {
                event.stopPropagation();
                pushHistory(board.id);
                setResizingStroke({
                  strokeId: selectedStroke.id,
                  originStroke: {
                    ...selectedStroke,
                    points: [...selectedStroke.points],
                  },
                  originBounds: selectedStrokeBounds,
                });
                event.currentTarget.setPointerCapture(event.pointerId);
              }}
            />
          </>
        )}

        {selectionRect && (
          <div
            className="absolute border-2 border-indigo-500 bg-indigo-500/20 pointer-events-none"
            style={{
              left: Math.min(selectionRect.startX, selectionRect.currentX),
              top: Math.min(selectionRect.startY, selectionRect.currentY),
              width: Math.abs(selectionRect.currentX - selectionRect.startX),
              height: Math.abs(selectionRect.currentY - selectionRect.startY),
              zIndex: 100,
            }}
          />
        )}
      </div>

      <div
        className="absolute inset-0 pointer-events-none -z-10"
        style={{
          backgroundImage: 'radial-gradient(#e5e7eb 1px, transparent 1px)',
          backgroundSize: `${20 * transform.scale}px ${20 * transform.scale}px`,
          backgroundPosition: `${transform.x}px ${transform.y}px`,
        }}
      />
    </div>
  );
}
