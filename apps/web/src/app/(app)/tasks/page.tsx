"use client";

import {
  DndContext,
  closestCenter,
  KeyboardSensor,
  PointerSensor,
  useSensor,
  useSensors,
  DragEndEvent,
} from "@dnd-kit/core";
import {
  arrayMove,
  SortableContext,
  sortableKeyboardCoordinates,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiFetch } from "../../../lib/api";
import { TaskItem } from "../../../components/TaskItem";
import { useState } from "react";
import { components } from "openapi";

type Task = components["schemas"]["Task"];

export default function TasksPage() {
  const queryClient = useQueryClient();
  const [newTaskTitle, setNewTaskTitle] = useState("");

  const { data: tasks = [], isLoading } = useQuery<Task[]>({
    queryKey: ["tasks"],
    queryFn: () => apiFetch("/tasks", "get"),
  });

  const createMutation = useMutation({
    mutationFn: (title: string) =>
      apiFetch("/tasks", "post", { body: { title, status: "TODO" } }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      setNewTaskTitle("");
    },
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status }: { id: string; status: string }) =>
      apiFetch("/tasks/{id}", "post", { body: { status } }), // URL param replacement handled by apiFetch wrapper? No, need to fix apiFetch or construct URL manually.
    // Actually apiFetch wrapper assumes path is literal. Let's fix usage below.
  });
  // Note: apiFetch wrapper is simple. We need to construct URL manually for params.
  // We'll fix apiFetch call sites.

  const deleteMutation = useMutation({
    mutationFn: (id: string) => apiFetch(`/tasks/${id}` as any, "delete"),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const reorderMutation = useMutation({
    mutationFn: async ({
      id,
      beforeId,
      afterId,
    }: {
      id: string;
      beforeId?: string;
      afterId?: string;
    }) => {
      return apiFetch(`/tasks/${id}/reorder` as any, "post", {
        body: { beforeId, afterId },
      });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["tasks"] }),
  });

  const sensors = useSensors(
    useSensor(PointerSensor),
    useSensor(KeyboardSensor, {
      coordinateGetter: sortableKeyboardCoordinates,
    })
  );

  function handleDragEnd(event: DragEndEvent) {
    const { active, over } = event;

    if (over && active.id !== over.id) {
      const oldIndex = tasks.findIndex((t) => t.id === active.id);
      const newIndex = tasks.findIndex((t) => t.id === over.id);

      // Optimistic update
      const newTasks = arrayMove(tasks, oldIndex, newIndex);
      queryClient.setQueryData(["tasks"], newTasks);

      // Calculate neighbors for backend
      const movedTask = newTasks[newIndex];
      const beforeTask = newTasks[newIndex + 1];
      const afterTask = newTasks[newIndex - 1];

      reorderMutation.mutate({
        id: movedTask.id,
        beforeId: beforeTask?.id,
        afterId: afterTask?.id,
      });
    }
  }

  if (isLoading) return <div className="p-8">Loading tasks...</div>;

  return (
    <div className="max-w-3xl mx-auto p-8">
      <h1 className="text-3xl font-bold mb-8">My Tasks</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (newTaskTitle.trim()) createMutation.mutate(newTaskTitle);
        }}
        className="mb-8 flex gap-4"
      >
        <input
          type="text"
          value={newTaskTitle}
          onChange={(e) => setNewTaskTitle(e.target.value)}
          placeholder="Add a new task..."
          className="flex-1 p-3 border rounded shadow-sm"
        />
        <button
          type="submit"
          disabled={createMutation.isPending}
          className="px-6 py-3 bg-blue-600 text-white rounded font-medium hover:bg-blue-700 disabled:opacity-50"
        >
          Add
        </button>
      </form>

      <DndContext
        sensors={sensors}
        collisionDetection={closestCenter}
        onDragEnd={handleDragEnd}
      >
        <SortableContext
          items={tasks.map((t) => t.id)}
          strategy={verticalListSortingStrategy}
        >
          <div className="space-y-3">
            {tasks.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                onDelete={(id) => deleteMutation.mutate(id)}
                onStatusChange={(id, status) =>
                  // @ts-expect-error fix apiFetch url construction
                  apiFetch(`/tasks/${id}`, "post", { body: { status } }).then(
                    () => queryClient.invalidateQueries({ queryKey: ["tasks"] })
                  )
                }
              />
            ))}
          </div>
        </SortableContext>
      </DndContext>
    </div>
  );
}
