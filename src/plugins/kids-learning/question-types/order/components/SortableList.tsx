'use client';

import { useId, type ReactNode } from 'react';
import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  TouchSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core';
import {
  SortableContext,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable';
import { CSS } from '@dnd-kit/utilities';
import { GripVertical } from 'lucide-react';

interface SortableItemProps {
  id: string;
  index: number;
  disabled?: boolean;
  renderItem: (id: string, index: number, handle: ReactNode) => ReactNode;
}

function SortableItem({ id, index, disabled, renderItem }: SortableItemProps) {
  const {
    attributes,
    listeners,
    setNodeRef,
    setActivatorNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({ id, disabled });

  const handle = (
    <button
      ref={setActivatorNodeRef}
      type="button"
      disabled={disabled}
      aria-label="Kéo để đổi vị trí"
      className="flex size-8 shrink-0 touch-none cursor-grab items-center justify-center rounded-base text-foreground/70 hover:text-foreground active:cursor-grabbing disabled:cursor-not-allowed disabled:opacity-40"
      {...attributes}
      {...listeners}
    >
      <GripVertical className="size-4" aria-hidden="true" />
    </button>
  );

  return (
    <li
      ref={setNodeRef}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
      }}
      className={isDragging ? 'relative z-10 rounded-base shadow-shadow' : undefined}
    >
      {renderItem(id, index, handle)}
    </li>
  );
}

/**
 * Accessible drag-and-drop vertical list powered by dnd-kit.
 * Dragging activates only from the grip handle so touch-scrolling over item content works normally.
 */
export function SortableList({
  ids,
  disabled,
  renderItem,
  onReorder,
}: {
  ids: string[];
  disabled?: boolean;
  renderItem: (id: string, index: number, handle: ReactNode) => ReactNode;
  onReorder: (from: number, to: number) => void;
}) {
  const dndId = useId();
  const activeSensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 5 } }),
    useSensor(TouchSensor, { activationConstraint: { delay: 100, tolerance: 5 } }),
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  );
  const emptySensors = useSensors();

  function handleDragEnd(event: DragEndEvent) {
    if (disabled) return;
    const { active, over } = event;
    if (!over || active.id === over.id) return;
    const from = ids.indexOf(String(active.id));
    const to = ids.indexOf(String(over.id));
    if (from === -1 || to === -1 || from === to) return;
    onReorder(from, to);
  }

  return (
    <DndContext
      id={dndId}
      sensors={disabled ? emptySensors : activeSensors}
      collisionDetection={closestCenter}
      onDragEnd={handleDragEnd}
    >
      <SortableContext items={ids} strategy={verticalListSortingStrategy}>
        <ul className="flex flex-col gap-2">
          {ids.map((id, index) => (
            <SortableItem
              key={id}
              id={id}
              index={index}
              disabled={disabled}
              renderItem={renderItem}
            />
          ))}
        </ul>
      </SortableContext>
    </DndContext>
  );
}
