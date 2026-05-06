"use client";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import { GripVertical, X, RectangleHorizontal, Square } from "lucide-react";
import { cn } from "@/lib/utils";
import type { WidgetId, WidgetSize } from "@/lib/widget-config";
import { WIDGET_META } from "@/lib/widget-config";

interface Props {
  id: WidgetId;
  size: WidgetSize;
  editMode: boolean;
  onRemove: (id: WidgetId) => void;
  onResize: (id: WidgetId, size: WidgetSize) => void;
  children: React.ReactNode;
}

export function DraggableWidget({ id, size, editMode, onRemove, onResize, children }: Props) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } =
    useSortable({ id });

  const style = {
    transform: CSS.Transform.toString(transform),
    transition,
  };

  return (
    <div
      ref={setNodeRef}
      style={style}
      className={cn(
        "relative group/widget rounded-2xl transition-all duration-150",
        size === "half" ? "col-span-1" : "col-span-2",
        isDragging && "opacity-50 z-50 shadow-2xl scale-[1.01]",
        editMode && "ring-2 ring-primary/20 ring-offset-2 ring-offset-background"
      )}
    >
      {/* Edit mode header bar */}
      {editMode && (
        <div className="absolute -top-3.5 left-0 right-0 flex items-center justify-between z-10 px-1">
          {/* Left: drag handle + label */}
          <div className="flex items-center gap-1 bg-primary text-primary-foreground text-[11px] font-semibold px-2 py-1 rounded-full shadow-md">
            <button
              {...attributes}
              {...listeners}
              className="cursor-grab active:cursor-grabbing touch-none p-0.5"
              title="Drag to reorder"
            >
              <GripVertical className="w-3.5 h-3.5" />
            </button>
            <span className="mx-0.5">{WIDGET_META[id].label}</span>
          </div>

          {/* Right: size toggles + remove */}
          <div className="flex items-center gap-1">
            <div className="flex items-center bg-card border border-border rounded-full shadow-md overflow-hidden text-[10px] font-semibold">
              <button
                onClick={() => onResize(id, "half")}
                title="Half width"
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1.5 transition-colors",
                  size === "half"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <Square className="w-2.5 h-2.5" />½
              </button>
              <button
                onClick={() => onResize(id, "full")}
                title="Full width"
                className={cn(
                  "flex items-center gap-1 px-2.5 py-1.5 transition-colors border-l border-border",
                  size === "full"
                    ? "bg-primary text-primary-foreground"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <RectangleHorizontal className="w-3 h-2.5" />Full
              </button>
            </div>
            <button
              onClick={() => onRemove(id)}
              className="w-6 h-6 rounded-full bg-destructive text-destructive-foreground flex items-center justify-center shadow-md hover:scale-110 transition-transform"
              title="Remove widget"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
        </div>
      )}

      <div className={cn(editMode && "mt-4")}>{children}</div>
    </div>
  );
}
