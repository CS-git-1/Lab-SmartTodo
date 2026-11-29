import { useState } from "react";
import TodoItem from "./TodoItem.jsx";
import { Sparkles, SearchX, Plus } from "lucide-react";

export default function TodoList({
    todos,
    hasTasks = todos.length > 0,
    isDragEnabled = true,
    projects = [],
    onStartCreate,
    onToggle,
    onDelete,
    onEdit,
    onReorder,
    priorityLabels,
    pendingTaskIds,
}) {
    const [draggedIndex, setDraggedIndex] = useState(null);
    const [dragOverIndex, setDragOverIndex] = useState(null);

    function handleDragStart(e, index) {
        setDraggedIndex(index);
        e.dataTransfer.effectAllowed = "move";
        e.dataTransfer.setData("text/plain", index.toString());
    }

    function handleDragOver(e, index) {
        e.preventDefault();
        e.dataTransfer.dropEffect = "move";
        if (dragOverIndex !== index) {
            setDragOverIndex(index);
        }
    }

    function handleDragEnd() {
        setDraggedIndex(null);
        setDragOverIndex(null);
    }

    function handleDrop(e, targetIndex) {
        e.preventDefault();
        if (draggedIndex === null || draggedIndex === targetIndex) {
            handleDragEnd();
            return;
        }
        const updated = [...todos];
        const [movedItem] = updated.splice(draggedIndex, 1);
        updated.splice(targetIndex, 0, movedItem);
        onReorder?.(updated);
        handleDragEnd();
    }

    function handleMoveByStep(index, delta) {
        const targetIndex = index + delta;
        if (targetIndex < 0 || targetIndex >= todos.length) return;
        const updated = [...todos];
        const [movedItem] = updated.splice(index, 1);
        updated.splice(targetIndex, 0, movedItem);
        onReorder?.(updated);
    }

    if (todos.length === 0) {
        return (
            <ul className="todo-list">
                <li className="empty-state-card" role="status">
                    {hasTasks ? (
                        <>
                            <div className="empty-icon-wrap search-empty">
                                <SearchX size={36} />
                            </div>
                            <h3>ไม่พบงานที่ค้นหา</h3>
                            <p>ลองปรับคำค้นหา หรือเปลี่ยนตัวกรองระดับความสำคัญแล้วดูอีกครั้ง</p>
                        </>
                    ) : (
                        <>
                            <div className="empty-icon-wrap celebrate-empty">
                                <Sparkles size={36} />
                            </div>
                            <h3>ยังไม่มีรายการงาน</h3>
                            <p>เริ่มต้นจัดระเบียบวันของคุณด้วยการสร้างงานแรกกันเลย!</p>
                            <button className="empty-create-btn" type="button" onClick={onStartCreate}>
                                <Plus size={16} />
                                <span>สร้างงานแรกของคุณ</span>
                            </button>
                        </>
                    )}
                </li>
            </ul>
        );
    }

    return (
        <ul className="todo-list">
            {todos.map((todo, index) => (
                <TodoItem
                    key={todo.id}
                    todo={todo}
                    index={index}
                    onToggle={onToggle}
                    onDelete={onDelete}
                    onEdit={onEdit}
                    priorityLabels={priorityLabels}
                    projects={projects}
                    isPending={pendingTaskIds?.has(todo.id) ?? false}
                    draggable={isDragEnabled}
                    isDragging={draggedIndex === index}
                    isDragOver={dragOverIndex === index}
                    onDragStart={handleDragStart}
                    onDragOver={handleDragOver}
                    onDragEnd={handleDragEnd}
                    onDrop={handleDrop}
                    showTouchReorder={isDragEnabled && todos.length > 1}
                    canMoveUp={index > 0}
                    canMoveDown={index < todos.length - 1}
                    onMoveUp={() => handleMoveByStep(index, -1)}
                    onMoveDown={() => handleMoveByStep(index, 1)}
                />
            ))}
        </ul>
    );
}
