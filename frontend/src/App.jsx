import { useEffect, useRef, useState } from "react";
import { CheckCircle2, ListTodo, Clock, AlertTriangle, PartyPopper, FileSpreadsheet, FileCode, X, Trash2, Upload, ChevronLeft, ChevronRight, Menu, PanelLeftOpen, Folder, FolderPlus, Plus, Sun, Moon } from "lucide-react";
import AuthForm from "./components/AuthForm.jsx";
import DashboardView from "./components/DashboardView.jsx";
import ProfileView from "./components/ProfileView.jsx";
import Sidebar from "./components/Sidebar.jsx";
import TodoFilter from "./components/TodoFilter.jsx";
import TodoForm from "./components/TodoForm.jsx";
import TodoList from "./components/TodoList.jsx";
import TodoSearch from "./components/TodoSearch.jsx";
import { getCurrentUser, logout } from "./api/authApi.js";
import { createProject, deleteProject, listProjects, updateProject } from "./api/projectApi.js";
import { createTask, deleteTask, listTasks, replaceTask, updateTask } from "./api/taskApi.js";
import "./App.css";

const priorityLabels = { low: "ความสำคัญน้อย", medium: "ความสำคัญปานกลาง", high: "ความสำคัญมาก", urgent: "เร่งด่วน" };
const allowedPriorities = ["low", "medium", "high", "urgent"];

function isValidDateString(value) {
    if (value === null || value === "") return true;
    if (typeof value !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
    const date = new Date(`${value}T00:00:00.000Z`);
    return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getPageNumbers(current, total) {
    if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
    const pages = [1];
    if (current > 3) pages.push("...");
    const start = Math.max(2, current - 1);
    const end = Math.min(total - 1, current + 1);
    for (let i = start; i <= end; i += 1) pages.push(i);
    if (current < total - 2) pages.push("...");
    pages.push(total);
    return pages;
}

export default function App() {
    const [isAuthenticated, setIsAuthenticated] = useState(false);
    const [isCheckingSession, setIsCheckingSession] = useState(true);
    const [user, setUser] = useState(null);
    const [startPage, setStartPage] = useState(() => {
        const saved = localStorage.getItem("smart-todo-start-page");
        return saved === "tasks" ? "tasks" : "dashboard";
    });
    const [currentView, setCurrentView] = useState(() => {
        const saved = localStorage.getItem("smart-todo-start-page");
        return saved === "tasks" ? "tasks" : "dashboard";
    }); // 'dashboard' | 'tasks' | 'profile'
    const [sidebarOpen, setSidebarOpen] = useState(() => {
        const saved = localStorage.getItem("smart-todo-sidebar-open");
        return saved === null ? true : saved === "true";
    });
    const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
    const [theme, setTheme] = useState(() => {
        return localStorage.getItem("smart-todo-theme") || (window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light");
    });
    const [fontSizeScale, setFontSizeScale] = useState(() => {
        const saved = localStorage.getItem("smart-todo-font-size");
        return ["normal", "medium", "large"].includes(saved) ? saved : "normal";
    });
    const [todos, setTodos] = useState([]);
    const [projects, setProjects] = useState([]);
    const [pendingTaskIds, setPendingTaskIds] = useState(() => new Set());
    const [isClearing, setIsClearing] = useState(false);
    const pendingTaskIdsRef = useRef(new Set());
    const clearInProgressRef = useRef(false);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState("");
    const [loadAttempt, setLoadAttempt] = useState(0);
    const [searchKeyword, setSearchKeyword] = useState("");
    const [statusFilter, setStatusFilter] = useState("all");
    const [priorityFilter, setPriorityFilter] = useState("all");
    const [dueFilter, setDueFilter] = useState("all");
    const [projectFilter, setProjectFilter] = useState("all");
    const [sortFilter, setSortFilter] = useState("manual");
    const [currentPage, setCurrentPage] = useState(1);
    const [pageSize, setPageSize] = useState(() => {
        const saved = localStorage.getItem("smart-todo-page-size");
        return saved === "all" || ["10", "20", "50"].includes(saved) ? saved : "10";
    });
    const [taskToDelete, setTaskToDelete] = useState(null);
    const [projectToDelete, setProjectToDelete] = useState(null);
    const [showCreateModal, setShowCreateModal] = useState(false);
    const [showAssignTasksModal, setShowAssignTasksModal] = useState(false);
    const [selectedTaskIdsForProject, setSelectedTaskIdsForProject] = useState(() => new Set());
    const [isAssigningTasks, setIsAssigningTasks] = useState(false);
    const [showClearConfirm, setShowClearConfirm] = useState(false);
    const [showExportModal, setShowExportModal] = useState(false);
    const [isImporting, setIsImporting] = useState(false);
    const [message, setMessage] = useState("");
    const [isError, setIsError] = useState(false);
    const [messageType, setMessageType] = useState("");
    const titleInputRef = useRef(null);
    const searchInputRef = useRef(null);
    const importFileRef = useRef(null);
    const toastTimerRef = useRef(null);

    useEffect(() => {
        document.documentElement.setAttribute("data-theme", theme);
        localStorage.setItem("smart-todo-theme", theme);
    }, [theme]);

    useEffect(() => {
        document.documentElement.setAttribute("data-font-size", fontSizeScale);
        localStorage.setItem("smart-todo-font-size", fontSizeScale);
    }, [fontSizeScale]);

    function toggleTheme() {
        setTheme((prev) => (prev === "dark" ? "light" : "dark"));
    }

    async function handleReorder(reorderedSubset) {
        const subsetIds = new Set(reorderedSubset.map((t) => t.id));
        const previousById = new Map(todos.map((t) => [t.id, t]));
        const subsetQueue = [...reorderedSubset];
        const merged = todos.map((t) => (subsetIds.has(t.id) ? subsetQueue.shift() : t));

        const updatedWithOrder = merged.map((t, index) => ({
            ...t,
            sortOrder: (index + 1) * 10,
        }));
        setTodos(updatedWithOrder);

        const changed = updatedWithOrder.filter((t) => previousById.get(t.id)?.sortOrder !== t.sortOrder);
        if (!changed.length) return;
        try {
            await Promise.all(changed.map((t) => updateTask(t.id, { sortOrder: t.sortOrder })));
        } catch (error) {
            showMessage(actionErrorMessage(error, "บันทึกลำดับงาน", "บันทึกลำดับงานไม่สำเร็จ"), true);
        }
    }

    useEffect(() => {
        let isActive = true;

        getCurrentUser()
            .then((currentUser) => {
                if (!isActive) return;
                setUser(currentUser);
                setIsAuthenticated(true);
            })
            .catch(() => {
                if (isActive) setIsAuthenticated(false);
            })
            .finally(() => {
                if (isActive) setIsCheckingSession(false);
            });

        return () => {
            isActive = false;
        };
    }, []);

    useEffect(() => {
        if (!isAuthenticated) return undefined;

        const controller = new AbortController();

        // FIX #4: แยก getCurrentUser กับ listTasks ออกจากกัน
        // เพื่อให้ setUser ถูกเรียกได้แม้ listTasks จะ fail
        getCurrentUser()
            .then((currentUser) => {
                setUser(currentUser);
                return Promise.all([
                    listTasks({}, { signal: controller.signal }),
                    listProjects({ signal: controller.signal }).catch(() => []),
                ]);
            })
            .then(([tasks, projectList]) => {
                setTodos(tasks);
                let orderedProjects = projectList;
                try {
                    const savedOrder = JSON.parse(localStorage.getItem("smart-todo-project-order") || "[]");
                    if (Array.isArray(savedOrder) && savedOrder.length > 0) {
                        const orderIndex = new Map(savedOrder.map((id, i) => [id, i]));
                        orderedProjects = [...projectList].sort((a, b) => {
                            const idxA = orderIndex.has(a.id) ? orderIndex.get(a.id) : Number.MAX_SAFE_INTEGER;
                            const idxB = orderIndex.has(b.id) ? orderIndex.get(b.id) : Number.MAX_SAFE_INTEGER;
                            return idxA - idxB;
                        });
                    }
                } catch {
                    // Ignore malformed saved order
                }
                setProjects(orderedProjects);
                setLoadError("");
                setMessage("");
                setMessageType("");
            })
            .catch((error) => {
                if (error.name === "AbortError") return;
                setLoadError(error.message || "โหลดรายการไม่สำเร็จ");
                if (error.status === 401) signOut();
            })
            .finally(() => {
                if (!controller.signal.aborted) setIsLoading(false);
            });

        return () => controller.abort();
    }, [isAuthenticated, loadAttempt]);

    function signOut() {
        logout().catch(() => {});
        setIsAuthenticated(false);
        setUser(null);
        setTodos([]);
        setIsLoading(false);
    }
    function acceptAuthentication(result) {
        setUser(result.user);
        setLoadError("");
        setIsLoading(true);
        setIsAuthenticated(true);
    }

    function retryLoad() {
        setLoadError("");
        setIsLoading(true);
        setLoadAttempt((attempt) => attempt + 1);
    }

    const hasOverlayOpen = Boolean(mobileMenuOpen || showCreateModal || showAssignTasksModal || taskToDelete || projectToDelete || showClearConfirm || showExportModal);

    useEffect(() => {
        if (!hasOverlayOpen) return undefined;
        const prevOverflow = document.body.style.overflow;
        document.body.style.overflow = "hidden";
        return () => {
            document.body.style.overflow = prevOverflow;
        };
    }, [hasOverlayOpen]);

    useEffect(() => {
        if (!hasOverlayOpen) return undefined;
        function handleKeyDown(e) {
            if (e.key === "Escape") {
                setTaskToDelete(null);
                setProjectToDelete(null);
                setShowExportModal(false);
                setShowClearConfirm(false);
                setMobileMenuOpen(false);
                setShowCreateModal(false);
                setShowAssignTasksModal(false);
            }
        }
        document.addEventListener("keydown", handleKeyDown);
        return () => document.removeEventListener("keydown", handleKeyDown);
    }, [hasOverlayOpen]);

    useEffect(() => {
        if (!isAuthenticated) return undefined;
        function handleShortcut(e) {
            if (e.ctrlKey || e.metaKey || e.altKey) return;
            if (taskToDelete || projectToDelete || showExportModal || showClearConfirm || showCreateModal || showAssignTasksModal) return;
            const tag = e.target?.tagName;
            if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || e.target?.isContentEditable) return;

            if (e.key === "/" && currentView === "tasks") {
                e.preventDefault();
                searchInputRef.current?.focus();
            } else if (e.key === "n" || e.key === "N") {
                e.preventDefault();
                setShowCreateModal(true);
            }
        }
        document.addEventListener("keydown", handleShortcut);
        return () => document.removeEventListener("keydown", handleShortcut);
    }, [isAuthenticated, currentView, taskToDelete, projectToDelete, showExportModal, showClearConfirm, showCreateModal, showAssignTasksModal]);

    function showMessage(text, error = false) {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setMessage(text);
        setIsError(error);
        setMessageType(error ? "error" : "success");
        toastTimerRef.current = setTimeout(() => {
            setMessage("");
            setMessageType("");
        }, error ? 5000 : 3200);
    }

    function showPendingMessage(text) {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setMessage(text);
        setIsError(false);
        setMessageType("pending");
    }

    function dismissToast() {
        if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
        setMessage("");
        setMessageType("");
    }

    function actionErrorMessage(error, action, fallback) {
        const reason = error?.message || fallback;
        if (error?.status === 400 || error?.status === 422) {
            return `${reason} ตรวจข้อมูลตามข้อความแล้วลอง${action}อีกครั้ง`;
        }
        if (error?.status === 401) {
            return `${reason} เซสชันอาจหมดอายุ กรุณาเข้าสู่ระบบใหม่แล้วลองอีกครั้ง`;
        }
        if (error?.status === 404) {
            return `${reason} โหลดรายการล่าสุดก่อน แล้วลอง${action}อีกครั้ง`;
        }
        if (error?.status === 409) {
            return `${reason} ตรวจสอบรายการล่าสุดแล้วลอง${action}อีกครั้ง`;
        }
        return `${reason} ตรวจสอบการเชื่อมต่อแล้วลอง${action}อีกครั้ง`;
    }

    function beginTaskRequest(id) {
        if (pendingTaskIdsRef.current.has(id)) return false;
        pendingTaskIdsRef.current.add(id);
        setPendingTaskIds(new Set(pendingTaskIdsRef.current));
        return true;
    }

    function finishTaskRequest(id) {
        pendingTaskIdsRef.current.delete(id);
        setPendingTaskIds(new Set(pendingTaskIdsRef.current));
    }

    async function handleCreateProject(name) {
        try {
            const created = await createProject({ name });
            setProjects((items) => [...items, created]);
            showMessage(`สร้างหมวดหมู่ "${created.name}" แล้ว`);
            return true;
        } catch (error) {
            showMessage(actionErrorMessage(error, "สร้างหมวดหมู่", "สร้างหมวดหมู่ไม่สำเร็จ"), true);
            return false;
        }
    }

    async function handleRenameProject(projectId, name) {
        try {
            const updated = await updateProject(projectId, { name });
            setProjects((items) => items.map((p) => (p.id === projectId ? updated : p)));
            showMessage(`เปลี่ยนชื่อหมวดหมู่เป็น "${updated.name}" แล้ว`);
            return true;
        } catch (error) {
            showMessage(actionErrorMessage(error, "เปลี่ยนชื่อหมวดหมู่", "เปลี่ยนชื่อหมวดหมู่ไม่สำเร็จ"), true);
            return false;
        }
    }

    function promptDeleteProject(proj) {
        setProjectToDelete(proj);
    }

    async function confirmDeleteProject() {
        if (!projectToDelete) return;
        const proj = projectToDelete;
        setProjectToDelete(null);
        try {
            await deleteProject(proj.id);
            setProjects((items) => items.filter((p) => p.id !== proj.id));
            setTodos((items) => items.map((t) => (t.projectId === proj.id ? { ...t, projectId: null } : t)));
            if (projectFilter === proj.id) setProjectFilter("all");
            showMessage(`ลบหมวดหมู่ "${proj.name}" แล้ว (รายการงานทั้งหมดยังคงอยู่)`);
        } catch (error) {
            showMessage(actionErrorMessage(error, "ลบหมวดหมู่", "ลบหมวดหมู่ไม่สำเร็จ"), true);
        }
    }

    function openAssignTasksModal() {
        setSelectedTaskIdsForProject(new Set());
        setShowAssignTasksModal(true);
    }

    function toggleTaskSelectionForProject(taskId) {
        setSelectedTaskIdsForProject((prev) => {
            const next = new Set(prev);
            if (next.has(taskId)) next.delete(taskId);
            else next.add(taskId);
            return next;
        });
    }

    async function handleBatchAssignToProject() {
        if (projectFilter === "all" || projectFilter === "none" || selectedTaskIdsForProject.size === 0 || isAssigningTasks) return;
        const targetProject = projects.find((p) => p.id === projectFilter);
        const ids = Array.from(selectedTaskIdsForProject);
        setIsAssigningTasks(true);
        showPendingMessage("กำลังย้ายงานเข้าหมวดหมู่...");
        try {
            const results = await Promise.allSettled(ids.map((id) => updateTask(id, { projectId: projectFilter })));
            const succeededIds = new Set();
            results.forEach((res, idx) => {
                if (res.status === "fulfilled") succeededIds.add(ids[idx]);
            });
            if (succeededIds.size > 0) {
                setTodos((items) => items.map((t) => (succeededIds.has(t.id) ? { ...t, projectId: projectFilter } : t)));
            }
            setShowAssignTasksModal(false);
            setSelectedTaskIdsForProject(new Set());
            if (succeededIds.size === ids.length) {
                showMessage(`ย้ายงาน ${succeededIds.size} รายการเข้าหมวดหมู่ "${targetProject?.name || ""}" แล้ว`);
            } else if (succeededIds.size > 0) {
                showMessage(`ย้ายสำเร็จ ${succeededIds.size}/${ids.length} รายการ`, true);
            } else {
                showMessage("ย้ายงานเข้าหมวดหมู่ไม่สำเร็จ", true);
            }
        } finally {
            setIsAssigningTasks(false);
        }
    }

    async function handleAddTodo({ title, description, priority, dueDate, projectId = null }) {
        const cleanTitle = typeof title === "string" ? title.trim() : "";
        // FIX #7: title max 300 ตรงกับ backend
        if (!cleanTitle || cleanTitle.length > 300 || !allowedPriorities.includes(priority)
            || typeof description !== "string" || !isValidDateString(dueDate)) {
            showMessage("ตรวจสอบชื่อ รายละเอียด ระดับความสำคัญ และวันกำหนดส่ง", true);
            return { ok: false };
        }
        showPendingMessage("กำลังบันทึกงาน...");
        try {
            const todo = await createTask({ title: cleanTitle, description: description.trim(), priority, dueDate: dueDate || null, projectId: projectId || null });
            setTodos((items) => [...items, todo]);
            showMessage(`เพิ่มงาน "${cleanTitle}" แล้ว`);
            return { ok: true };
        } catch (error) {
            showMessage(actionErrorMessage(error, "เพิ่มงาน", "เพิ่มงานไม่สำเร็จ"), true);
            return { ok: false };
        }
    }

    async function handleToggle(id) {
        const current = todos.find((todo) => todo.id === id);
        if (!current || !beginTaskRequest(id)) return;
        showPendingMessage("กำลังบันทึกสถานะงาน...");
        try {
            const saved = await replaceTask(id, { ...current, completed: !current.completed });
            setTodos((items) => items.map((todo) => todo.id === id ? saved : todo));
            showMessage("อัปเดตสถานะงานแล้ว");
        } catch (error) { showMessage(actionErrorMessage(error, "เปลี่ยนสถานะ", "อัปเดตสถานะไม่สำเร็จ"), true); }
        finally { finishTaskRequest(id); }
    }

    function handlePromptDelete(task) {
        setTaskToDelete(task);
    }

    async function confirmDeleteTask() {
        if (!taskToDelete) return;
        const task = taskToDelete;
        setTaskToDelete(null);
        if (!beginTaskRequest(task.id)) return;
        showPendingMessage("กำลังลบงาน...");
        try {
            await deleteTask(task.id);
            setTodos((items) => items.filter((todo) => todo.id !== task.id));
            showMessage(`ลบงาน "${task.title}" แล้ว`);
        } catch (error) { showMessage(actionErrorMessage(error, "ลบงาน", "ลบงานไม่สำเร็จ"), true); }
        finally { finishTaskRequest(task.id); }
    }

    function handleExportCsv() {
        const headers = ["ชื่องาน", "รายละเอียด", "ระดับความสำคัญ", "วันกำหนดส่ง", "สถานะ"];
        const rows = todos.map((t) => [
            `"${(t.title || "").replace(/"/g, '""')}"`,
            `"${(t.description || "").replace(/"/g, '""')}"`,
            `"${priorityLabels[t.priority] || t.priority}"`,
            `"${t.dueDate || "-"}"`,
            `"${t.completed ? "เสร็จแล้ว" : "รอดำเนินการ"}"`,
        ]);
        const csvContent = "\uFEFF" + [headers.join(","), ...rows.map((r) => r.join(","))].join("\r\n");
        const blob = new Blob([csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `smart-todo-${new Date().toISOString().slice(0, 10)}.csv`;
        link.click();
        URL.revokeObjectURL(url);
        setShowExportModal(false);
        showMessage("ส่งออกไฟล์ CSV สำเร็จ");
    }

    function handleExportJson() {
        const data = JSON.stringify(todos, null, 2);
        const blob = new Blob([data], { type: "application/json;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `smart-todo-backup-${new Date().toISOString().slice(0, 10)}.json`;
        link.click();
        URL.revokeObjectURL(url);
        setShowExportModal(false);
        showMessage("ส่งออกไฟล์ JSON สำเร็จ");
    }

    async function handleEdit(id, changes) {
        const current = todos.find((todo) => todo.id === id);
        const cleanTitle = typeof changes.title === "string" ? changes.title.trim() : "";
        // FIX #7: title max 300 ตรงกับ backend
        if (!current || !cleanTitle || cleanTitle.length > 300 || typeof changes.description !== "string"
            || changes.description.length > 2000 || !allowedPriorities.includes(changes.priority)
            || !isValidDateString(changes.dueDate)) {
            showMessage("ข้อมูล task ไม่ถูกต้อง กรุณาตรวจสอบอีกครั้ง", true);
            return { ok: false };
        }
        if (!beginTaskRequest(id)) return { ok: false };
        showPendingMessage("กำลังบันทึกการแก้ไข...");
        try {
            const saved = await replaceTask(id, {
                ...changes,
                title: cleanTitle,
                dueDate: changes.dueDate || null,
                completed: current.completed,
            });
            setTodos((items) => items.map((todo) => todo.id === id ? saved : todo));
            showMessage("บันทึกการแก้ไขแล้ว");
            return { ok: true };
        } catch (error) {
            showMessage(actionErrorMessage(error, "บันทึกการแก้ไข", "แก้ไขงานไม่สำเร็จ"), true);
            return { ok: false };
        } finally { finishTaskRequest(id); }
    }

    async function handleImportJson(event) {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        setIsImporting(true);
        showPendingMessage("กำลังนำเข้าข้อมูล...");
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!Array.isArray(parsed)) {
                throw new Error("รูปแบบไฟล์ JSON ไม่ถูกต้อง (ต้องเป็น Array ของรายการงาน)");
            }
            const validItems = parsed
                .filter((item) => item && typeof item.title === "string" && item.title.trim())
                .map((item) => ({
                    title: item.title.trim().slice(0, 300),
                    description: typeof item.description === "string" ? item.description.slice(0, 2000) : "",
                    priority: allowedPriorities.includes(item.priority) ? item.priority : "medium",
                    dueDate: isValidDateString(item.dueDate) && item.dueDate ? item.dueDate : null,
                }));

            if (!validItems.length) {
                throw new Error("ไม่พบรายการงานที่นำเข้าได้ในไฟล์นี้");
            }

            const results = await Promise.allSettled(validItems.map((item) => createTask(item)));
            const created = results.filter((r) => r.status === "fulfilled").map((r) => r.value);
            if (created.length > 0) {
                setTodos((items) => [...created, ...items]);
            }
            setShowExportModal(false);
            if (created.length === validItems.length) {
                showMessage(`นำเข้างานสำเร็จ ${created.length} รายการ`);
            } else if (created.length > 0) {
                showMessage(`นำเข้าสำเร็จ ${created.length}/${validItems.length} รายการ`, true);
            } else {
                throw new Error("ไม่สามารถนำเข้ารายการงานได้");
            }
        } catch (error) {
            showMessage(error.message || "นำเข้าไฟล์ JSON ไม่สำเร็จ", true);
        } finally {
            setIsImporting(false);
        }
    }

    function promptClearCompleted() {
        const completedCount = todos.filter((todo) => todo.completed).length;
        if (!completedCount || clearInProgressRef.current) return;
        setShowClearConfirm(true);
    }

    async function handleClearCompleted() {
        setShowClearConfirm(false);
        const completed = todos.filter((todo) => todo.completed);
        if (!completed.length || clearInProgressRef.current || completed.some((todo) => pendingTaskIdsRef.current.has(todo.id))) return;
        clearInProgressRef.current = true;
        setIsClearing(true);
        showPendingMessage("กำลังลบงานที่เสร็จแล้ว...");
        completed.forEach((todo) => pendingTaskIdsRef.current.add(todo.id));
        setPendingTaskIds(new Set(pendingTaskIdsRef.current));
        try {
            const results = await Promise.allSettled(completed.map((todo) => deleteTask(todo.id)));
            const failedRequest = results.find((result) => result.status === "rejected");
            if (failedRequest) {
                const latestTodos = await listTasks().catch(() => null);
                if (latestTodos) setTodos(latestTodos);
                throw failedRequest.reason;
            }
            const deleted = new Set(completed.map((todo) => todo.id));
            setTodos((items) => items.filter((todo) => !deleted.has(todo.id)));
            showMessage(`ลบงานที่เสร็จแล้ว ${completed.length} รายการ`);
        } catch (error) {
            showMessage(actionErrorMessage(error, "ล้างงานที่เสร็จแล้ว", "ล้างรายการไม่สำเร็จ"), true);
        } finally {
            completed.forEach((todo) => pendingTaskIdsRef.current.delete(todo.id));
            setPendingTaskIds(new Set(pendingTaskIdsRef.current));
            clearInProgressRef.current = false;
            setIsClearing(false);
        }
    }

    const now = new Date();
    const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;

    const dueCounts = {
        today: todos.filter((todo) => !todo.completed && todo.dueDate === todayStr).length,
        overdue: todos.filter((todo) => !todo.completed && todo.dueDate && todo.dueDate < todayStr).length,
    };

    const projectCounts = projects.reduce((acc, proj) => {
        acc[proj.id] = todos.filter((todo) => todo.projectId === proj.id).length;
        return acc;
    }, {});

    const query = searchKeyword.trim().toLocaleLowerCase();
    const filteredTodos = todos.filter((todo) => {
        // FIX #3 (null guard): ใช้ optional chaining กัน crash ถ้า description เป็น null
        const matchesSearch = !query || [todo.title, todo.description].some((value) => value?.toLocaleLowerCase().includes(query));
        const matchesStatus = statusFilter === "all"
            || (statusFilter === "active" && !todo.completed)
            || (statusFilter === "completed" && todo.completed);
        const matchesDue = dueFilter === "all"
            || (dueFilter === "today" && !todo.completed && todo.dueDate === todayStr)
            || (dueFilter === "overdue" && !todo.completed && Boolean(todo.dueDate && todo.dueDate < todayStr));
        const matchesProject = projectFilter === "all"
            || (projectFilter === "none" ? !todo.projectId : todo.projectId === projectFilter);
        return matchesSearch && matchesStatus && matchesDue && matchesProject && (priorityFilter === "all" || todo.priority === priorityFilter);
    });

    const priorityWeights = { urgent: 4, high: 3, medium: 2, low: 1 };
    const displayedTodos = [...filteredTodos].sort((a, b) => {
        if (sortFilter === "dueDate") {
            if (!a.dueDate && !b.dueDate) return 0;
            if (!a.dueDate) return 1;
            if (!b.dueDate) return -1;
            return a.dueDate.localeCompare(b.dueDate);
        }
        if (sortFilter === "priority") {
            return (priorityWeights[b.priority] || 0) - (priorityWeights[a.priority] || 0);
        }
        if (sortFilter === "newest") {
            const timeA = a.createdAt ? new Date(a.createdAt).getTime() : (a.id || 0);
            const timeB = b.createdAt ? new Date(b.createdAt).getTime() : (b.id || 0);
            return timeB - timeA;
        }
        return 0;
    });

    const counts = {
        all: todos.length,
        active: todos.filter((todo) => !todo.completed).length,
        completed: todos.filter((todo) => todo.completed).length,
    };

    const totalItems = displayedTodos.length;
    const numericPageSize = pageSize === "all" ? 0 : Number(pageSize) || 10;
    const totalPages = numericPageSize === 0 ? 1 : Math.max(1, Math.ceil(totalItems / numericPageSize));
    const safePage = Math.min(currentPage, totalPages);
    const startIndex = numericPageSize === 0 ? 0 : (safePage - 1) * numericPageSize;
    const paginatedTodos = numericPageSize === 0
        ? displayedTodos
        : displayedTodos.slice(startIndex, startIndex + numericPageSize);

    function handlePageSizeChange(nextSize) {
        setPageSize(nextSize);
        localStorage.setItem("smart-todo-page-size", nextSize);
        setCurrentPage(1);
    }

    const progressPercent = counts.all > 0 ? Math.round((counts.completed / counts.all) * 100) : 0;
    const isAllDone = counts.all > 0 && counts.completed === counts.all;

    if (isCheckingSession) return <main className="app"><p role="status" className="state-loading">กำลังตรวจสอบการเข้าสู่ระบบ...</p></main>;
    if (!isAuthenticated) return <AuthForm onAuthenticated={acceptAuthentication} theme={theme} onToggleTheme={toggleTheme} />;
    if (isLoading && !user) return <main className="app"><p role="status" className="state-loading">กำลังเชื่อมต่อ...</p></main>;

    return (
        <div className={`app-shell${sidebarOpen ? " sidebar-open" : " sidebar-collapsed"}`}>
            <Sidebar
                isOpen={sidebarOpen}
                mobileOpen={mobileMenuOpen}
                onCloseDesktop={() => {
                    setSidebarOpen(false);
                    localStorage.setItem("smart-todo-sidebar-open", "false");
                }}
                onCloseMobile={() => setMobileMenuOpen(false)}
                user={user}
                currentView={currentView}
                onSelectView={setCurrentView}
                statusFilter={statusFilter}
                dueFilter={dueFilter}
                priorityFilter={priorityFilter}
                projectFilter={projectFilter}
                projects={projects}
                projectCounts={projectCounts}
                counts={counts}
                dueCounts={dueCounts}
                onSelectSmartView={({ status, due, project }) => {
                    setCurrentView("tasks");
                    setStatusFilter(status);
                    setDueFilter(due);
                    if (project !== undefined) setProjectFilter(project);
                    setCurrentPage(1);
                }}
                onTogglePriority={(prio) => {
                    setCurrentView("tasks");
                    setPriorityFilter((prev) => (prev === prio ? "all" : prio));
                    setCurrentPage(1);
                }}
                onSelectProject={(projId) => {
                    setCurrentView("tasks");
                    setProjectFilter(projId);
                    setCurrentPage(1);
                }}
                onCreateProject={handleCreateProject}
                onRenameProject={handleRenameProject}
                onDeleteProject={promptDeleteProject}
                onReorderProjects={(reordered) => {
                    setProjects(reordered);
                    localStorage.setItem("smart-todo-project-order", JSON.stringify(reordered.map((p) => p.id)));
                }}
                onQuickAdd={() => setShowCreateModal(true)}
                onOpenExport={() => setShowExportModal(true)}
                onSignOut={signOut}
            />
            <main className="app app-main">
                <header className={`app-header${currentView !== "tasks" ? " is-compact" : ""}`}>
                    <div className="top-menu-bar">
                        <div className="top-menu-bar-left">
                            {!sidebarOpen && (
                                <button
                                    type="button"
                                    className="sidebar-open-btn desktop-only"
                                    onClick={() => {
                                        setSidebarOpen(true);
                                        localStorage.setItem("smart-todo-sidebar-open", "true");
                                    }}
                                    title="แสดงเมนูด้านซ้าย"
                                    aria-label="แสดงเมนูด้านซ้าย"
                                >
                                    <PanelLeftOpen size={16} />
                                    <span>เมนู</span>
                                </button>
                            )}
                            <button
                                type="button"
                                className="sidebar-open-btn mobile-only"
                                onClick={() => setMobileMenuOpen(true)}
                                title="เปิดเมนู"
                                aria-label="เปิดเมนู"
                            >
                                <Menu size={17} />
                                <span>เมนู</span>
                            </button>
                        </div>
                        <div className="top-right-controls">
                            <button
                                className="theme-toggle-btn"
                                type="button"
                                onClick={toggleTheme}
                                title={theme === "dark" ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
                                aria-label={theme === "dark" ? "เปลี่ยนเป็นโหมดสว่าง" : "เปลี่ยนเป็นโหมดมืด"}
                            >
                                {theme === "dark" ? <Sun size={15} /> : <Moon size={15} />}
                            </button>
                            <div className="font-scale-buttons" role="group" aria-label="ปรับขนาดข้อความ">
                                {(() => {
                                    const fontSteps = ["normal", "medium", "large"];
                                    const fontLabels = { normal: "100%", medium: "115%", large: "130%" };
                                    const idx = Math.max(0, fontSteps.indexOf(fontSizeScale));
                                    return (
                                        <>
                                            <button
                                                type="button"
                                                className="font-scale-btn"
                                                onClick={() => idx > 0 && setFontSizeScale(fontSteps[idx - 1])}
                                                disabled={idx <= 0}
                                                title={`ลดขนาดข้อความ (ปัจจุบัน ${fontLabels[fontSizeScale]})`}
                                                aria-label="ลดขนาดข้อความ"
                                            >
                                                A-
                                            </button>
                                            <button
                                                type="button"
                                                className="font-scale-btn"
                                                onClick={() => idx < fontSteps.length - 1 && setFontSizeScale(fontSteps[idx + 1])}
                                                disabled={idx >= fontSteps.length - 1}
                                                title={`เพิ่มขนาดข้อความ (ปัจจุบัน ${fontLabels[fontSizeScale]})`}
                                                aria-label="เพิ่มขนาดข้อความ"
                                            >
                                                A+
                                            </button>
                                        </>
                                    );
                                })()}
                            </div>
                        </div>
                    </div>

                {currentView === "tasks" && (
                    <>
                        <p className="eyebrow">Smart Todo Dashboard</p>
                        <h1><span className="title-gradient">รายการที่ต้องทำ</span></h1>
                        <p className="intro">ค่อย ๆ ทำทีละอย่าง แล้ววันนี้จะไปได้ไกลกว่าที่คิด</p>

                        {/* Dashboard Stats Cards */}
                        <div className="stats-dashboard">
                            <div className="stat-card">
                                <div className="stat-icon-wrap total" aria-hidden="true">
                                    <ListTodo size={18} />
                                </div>
                                <div className="stat-info">
                                    <span className="stat-label">งานทั้งหมด</span>
                                    <span className="stat-value">{counts.all}</span>
                                </div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon-wrap active" aria-hidden="true">
                                    <Clock size={18} />
                                </div>
                                <div className="stat-info">
                                    <span className="stat-label">ยังไม่เสร็จ</span>
                                    <span className="stat-value">{counts.active}</span>
                                </div>
                            </div>
                            <div className="stat-card">
                                <div className="stat-icon-wrap completed" aria-hidden="true">
                                    <CheckCircle2 size={18} />
                                </div>
                                <div className="stat-info">
                                    <span className="stat-label">เสร็จแล้ว</span>
                                    <span className="stat-value">{counts.completed}</span>
                                </div>
                            </div>
                        </div>

                        {/* Progress Bar */}
                        {counts.all > 0 && (
                            <div className="progress-section">
                                <div className="progress-label-row">
                                    <span className="progress-label">ความคืบหน้าของงาน</span>
                                    <span className="progress-percent">{progressPercent}%</span>
                                </div>
                                <div className="progress-bar-bg" role="progressbar" aria-valuenow={progressPercent} aria-valuemin="0" aria-valuemax="100">
                                    <div className="progress-bar-fill" style={{ width: `${progressPercent}%` }} />
                                </div>
                            </div>
                        )}

                        {/* All Done Celebration */}
                        {isAllDone && (
                            <div className="celebration-banner" role="status">
                                <PartyPopper size={28} className="celebration-icon" />
                                <div className="celebration-text">
                                    <h4>ยอดเยี่ยมมาก! งานทั้งหมดเสร็จสิ้นแล้ว 🎉</h4>
                                    <p>คุณจัดการงานทั้งหมดเรียบร้อยแล้ว พักผ่อนหรือเริ่มเป้าหมายใหม่ได้เลย</p>
                                </div>
                            </div>
                        )}
                    </>
                )}
            </header>

            {currentView === "profile" ? (
                <ProfileView
                    user={user}
                    startPage={startPage}
                    onChangeStartPage={(nextPage) => {
                        setStartPage(nextPage);
                        localStorage.setItem("smart-todo-start-page", nextPage);
                        showMessage(`ตั้งหน้าเริ่มต้นเป็น "${nextPage === "dashboard" ? "ภาพรวม" : "รายการงานทั้งหมด"}" แล้ว`);
                    }}
                    fontSizeScale={fontSizeScale}
                    onChangeFontSize={(nextSize) => {
                        setFontSizeScale(nextSize);
                        const labels = { normal: "ปกติ (100%)", medium: "กลาง (115%)", large: "ใหญ่ (130%)" };
                        showMessage(`ปรับขนาดข้อความเริ่มต้นเป็น "${labels[nextSize]}" แล้ว`);
                    }}
                    theme={theme}
                    onChangeTheme={(nextTheme) => {
                        setTheme(nextTheme);
                        showMessage(`เปลี่ยนธีมเริ่มต้นเป็น "${nextTheme === "dark" ? "โหมดมืด" : "โหมดสว่าง"}" แล้ว`);
                    }}
                    onUserUpdated={(updated) => {
                        setUser(updated);
                        showMessage("อัปเดตข้อมูลส่วนตัวเรียบร้อยแล้ว");
                    }}
                    onBack={() => setCurrentView(startPage)}
                />
            ) : currentView === "dashboard" ? (
                <DashboardView
                    todos={todos}
                    projects={projects}
                    onSelectProject={(projId) => {
                        setProjectFilter(projId);
                        setStatusFilter("all");
                        setDueFilter("all");
                        setCurrentView("tasks");
                        setCurrentPage(1);
                    }}
                    onSelectSmartView={({ status, due }) => {
                        setStatusFilter(status);
                        setDueFilter(due);
                        setProjectFilter("all");
                        setCurrentView("tasks");
                        setCurrentPage(1);
                    }}
                    onGoToTasks={() => setCurrentView("tasks")}
                />
            ) : (

            <section className="panel" aria-label="จัดการรายการงาน">
                {projectFilter !== "all" && (
                    <div className="active-project-banner">
                        <Folder size={15} />
                        <span>
                            กำลังดูหมวดหมู่: <strong>
                                {projectFilter === "none"
                                    ? "ไม่มีหมวดหมู่"
                                    : (projects.find((p) => p.id === projectFilter)?.name || "หมวดหมู่")}
                            </strong>
                        </span>
                        <div className="banner-actions">
                            {projectFilter !== "none" && (
                                <button type="button" className="banner-add-tasks-btn" onClick={openAssignTasksModal}>
                                    <FolderPlus size={13} />
                                    <span>ย้ายงานเดิมเข้าหมวดนี้</span>
                                </button>
                            )}
                            <button type="button" className="clear-project-filter-btn" onClick={() => { setProjectFilter("all"); setCurrentPage(1); }}>
                                <X size={13} />
                                <span>แสดงทุกหมวดหมู่</span>
                            </button>
                        </div>
                    </div>
                )}
                <div className="tasks-toolbar-row">
                    <div className="search-section">
                        <TodoSearch
                            keyword={searchKeyword}
                            onSearchChange={(val) => { setSearchKeyword(val); setCurrentPage(1); }}
                            searchInputRef={searchInputRef}
                        />
                    </div>
                    <div className="tasks-toolbar-actions">
                        <span className="count">{displayedTodos.length} รายการที่ตรงเงื่อนไข</span>
                        <button
                            type="button"
                            className="section-add-btn"
                            onClick={() => setShowCreateModal(true)}
                            title="เพิ่มงานใหม่ (คีย์ลัด N)"
                        >
                            <Plus size={14} strokeWidth={2.5} />
                            <span>เพิ่มงานใหม่</span>
                        </button>
                    </div>
                </div>
                <TodoFilter
                    currentStatus={statusFilter}
                    currentPriority={priorityFilter}
                    currentSort={sortFilter}
                    currentDueFilter={dueFilter}
                    currentProject={projectFilter}
                    projects={projects}
                    counts={counts}
                    dueCounts={dueCounts}
                    onStatusChange={(val) => { setStatusFilter(val); setCurrentPage(1); }}
                    onPriorityChange={(val) => { setPriorityFilter(val); setCurrentPage(1); }}
                    onSortChange={(val) => { setSortFilter(val); setCurrentPage(1); }}
                    onDueFilterChange={(val) => { setDueFilter(val); setCurrentPage(1); }}
                    onProjectChange={(val) => { setProjectFilter(val); setCurrentPage(1); }}
                    onExport={() => setShowExportModal(true)}
                    onClearCompleted={promptClearCompleted}
                    isClearing={isClearing}
                />
                {isLoading ? (
                    <div className="skeleton-list" role="status" aria-label="กำลังโหลดรายการงาน">
                        <div className="skeleton-card">
                            <div className="skeleton-circle" />
                            <div className="skeleton-lines">
                                <div className="skeleton-line title" />
                                <div className="skeleton-line meta" />
                            </div>
                        </div>
                        <div className="skeleton-card">
                            <div className="skeleton-circle" />
                            <div className="skeleton-lines">
                                <div className="skeleton-line title short" />
                                <div className="skeleton-line meta" />
                            </div>
                        </div>
                        <div className="skeleton-card">
                            <div className="skeleton-circle" />
                            <div className="skeleton-lines">
                                <div className="skeleton-line title" />
                                <div className="skeleton-line meta" />
                            </div>
                        </div>
                    </div>
                ) : loadError ? (
                    <div className="form-message error-banner" role="alert">
                        <AlertTriangle size={18} />
                        <span>{loadError}</span>
                        <button className="retry-btn" type="button" onClick={retryLoad}>ลองใหม่อีกครั้ง</button>
                    </div>
                ) : (
                    <>
                        <TodoList
                            todos={paginatedTodos}
                            hasTasks={todos.length > 0}
                            isDragEnabled={sortFilter === "manual"}
                            projects={projects}
                            onStartCreate={() => setShowCreateModal(true)}
                            onToggle={handleToggle}
                            onDelete={handlePromptDelete}
                            onReorder={handleReorder}
                            pendingTaskIds={pendingTaskIds}
                            onEdit={handleEdit}
                            priorityLabels={priorityLabels}
                        />
                        {totalItems > 0 && (
                            <nav className="pagination-footer" aria-label="แบ่งหน้ารายการงาน">
                                <div className="pagination-info">
                                    <span>
                                        แสดง {startIndex + 1}–{Math.min(startIndex + paginatedTodos.length, totalItems)} จาก {totalItems} รายการ
                                    </span>
                                    <label className="pagination-size-label">
                                        <span>แสดง</span>
                                        <select
                                            className="pagination-size-select"
                                            value={pageSize}
                                            onChange={(e) => handlePageSizeChange(e.target.value)}
                                            aria-label="จำนวนรายการต่อหน้า"
                                        >
                                            <option value="10">10 / หน้า</option>
                                            <option value="20">20 / หน้า</option>
                                            <option value="50">50 / หน้า</option>
                                            <option value="all">ทั้งหมด</option>
                                        </select>
                                    </label>
                                </div>
                                {totalPages > 1 && (
                                    <div className="pagination-controls">
                                        <button
                                            type="button"
                                            className="page-btn"
                                            onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                                            disabled={safePage <= 1}
                                            aria-label="หน้าก่อนหน้า"
                                            title="หน้าก่อนหน้า"
                                        >
                                            <ChevronLeft size={15} />
                                        </button>
                                        {getPageNumbers(safePage, totalPages).map((item, idx) => (
                                            item === "..." ? (
                                                <span key={`ellipsis-${idx}`} className="page-ellipsis" aria-hidden="true">…</span>
                                            ) : (
                                                <button
                                                    key={item}
                                                    type="button"
                                                    className={`page-btn${safePage === item ? " active" : ""}`}
                                                    onClick={() => setCurrentPage(item)}
                                                    aria-current={safePage === item ? "page" : undefined}
                                                >
                                                    {item}
                                                </button>
                                            )
                                        ))}
                                        <button
                                            type="button"
                                            className="page-btn"
                                            onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                                            disabled={safePage >= totalPages}
                                            aria-label="หน้าถัดไป"
                                            title="หน้าถัดไป"
                                        >
                                            <ChevronRight size={15} />
                                        </button>
                                    </div>
                                )}
                            </nav>
                        )}
                    </>
                )}
            </section>
            )}

            {/* Floating Toast Notification */}
            {message && (
                <div className="toast-container" aria-live={isError ? "assertive" : "polite"}>
                    <div className={`toast-message${messageType ? ` ${messageType}` : ""}`} role={isError ? "alert" : "status"}>
                        <span className="toast-text">{message}</span>
                        {messageType !== "pending" && (
                            <button type="button" className="toast-close-btn" onClick={dismissToast} aria-label="ปิดการแจ้งเตือน">
                                <X size={14} />
                            </button>
                        )}
                    </div>
                </div>
            )}

            {/* Create Task Modal */}
            {showCreateModal && (
                <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="create-task-title" onClick={() => setShowCreateModal(false)}>
                    <div className="create-task-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="confirm-modal-header">
                            <h3 id="create-task-title">เพิ่มงานใหม่</h3>
                            <button type="button" className="icon-action-btn" onClick={() => setShowCreateModal(false)} title="ปิด (Esc)" style={{ marginLeft: "auto" }}>
                                <X size={16} />
                            </button>
                        </div>
                        <TodoForm
                            onAddTodo={handleAddTodo}
                            onCancel={() => setShowCreateModal(false)}
                            titleInputRef={titleInputRef}
                            projects={projects}
                            activeProjectId={projectFilter}
                        />
                    </div>
                </div>
            )}

            {/* Delete Project Confirmation Modal */}
            {projectToDelete && (
                <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-delete-project-title" onClick={() => setProjectToDelete(null)}>
                    <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="confirm-modal-header">
                            <div className="confirm-icon-wrap">
                                <Trash2 size={20} />
                            </div>
                            <h3 id="confirm-delete-project-title">ยืนยันการลบหมวดหมู่</h3>
                        </div>
                        <div className="confirm-modal-body">
                            <p>
                                คุณแน่ใจหรือไม่ว่าต้องการลบหมวดหมู่ <strong>"{projectToDelete.name}"</strong>?
                            </p>
                            <p className="confirm-safe-note">
                                💡 <strong>ปลอดภัย:</strong> ระบบจะลบเฉพาะโฟรเดอร์หมวดหมู่เท่านั้น รายการงานทั้งหมดข้างใน ({projectCounts[projectToDelete.id] || 0} งาน) <strong>จะไม่ถูกลบ</strong> และจะถูกย้ายกลับไปเป็น "ไม่มีหมวดหมู่"
                            </p>
                        </div>
                        <div className="modal-actions">
                            <button type="button" className="btn-cancel" onClick={() => setProjectToDelete(null)}>
                                ยกเลิก
                            </button>
                            <button type="button" className="btn-danger" onClick={confirmDeleteProject}>
                                ยืนยันการลบหมวดหมู่
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Batch Assign Existing Tasks to Project Modal */}
            {showAssignTasksModal && projectFilter !== "all" && projectFilter !== "none" && (() => {
                const targetProject = projects.find((p) => p.id === projectFilter);
                const availableTasks = todos
                    .filter((t) => t.projectId !== projectFilter)
                    .sort((a, b) => (a.projectId ? 1 : 0) - (b.projectId ? 1 : 0));
                return (
                    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="assign-tasks-title" onClick={() => setShowAssignTasksModal(false)}>
                        <div className="assign-tasks-modal" onClick={(e) => e.stopPropagation()}>
                            <div className="confirm-modal-header">
                                <h3 id="assign-tasks-title">ย้ายงานเข้าหมวด "{targetProject?.name}"</h3>
                                <button type="button" className="icon-action-btn" onClick={() => setShowAssignTasksModal(false)} title="ปิด (Esc)" style={{ marginLeft: "auto" }}>
                                    <X size={16} />
                                </button>
                            </div>
                            <div className="confirm-modal-body">
                                <p>เลือกรายการงานเดิม (ที่ยังไม่มีหมวดหมู่หรืออยู่หมวดอื่น) เพื่อย้ายเข้ามาในหมวดหมู่นี้:</p>
                            </div>
                            {availableTasks.length === 0 ? (
                                <p className="assign-empty-msg">ไม่มีรายการงานอื่นให้ย้ายเข้ามาเพิ่มแล้ว</p>
                            ) : (
                                <div className="assign-task-list">
                                    {availableTasks.map((t) => {
                                        const currentProj = projects.find((p) => p.id === t.projectId);
                                        const isChecked = selectedTaskIdsForProject.has(t.id);
                                        return (
                                            <label key={t.id} className={`assign-task-row${isChecked ? " is-selected" : ""}`}>
                                                <input
                                                    type="checkbox"
                                                    checked={isChecked}
                                                    onChange={() => toggleTaskSelectionForProject(t.id)}
                                                    disabled={isAssigningTasks}
                                                />
                                                <span className={`assign-task-title${t.completed ? " is-done" : ""}`}>{t.title}</span>
                                                <span className="assign-task-proj-tag">
                                                    {currentProj ? currentProj.name : "ไม่มีหมวดหมู่"}
                                                </span>
                                            </label>
                                        );
                                    })}
                                </div>
                            )}
                            <div className="modal-actions" style={{ marginTop: "16px" }}>
                                <button type="button" className="btn-cancel" onClick={() => setShowAssignTasksModal(false)} disabled={isAssigningTasks}>
                                    ยกเลิก
                                </button>
                                <button
                                    type="button"
                                    className="add-button"
                                    style={{ marginLeft: 0 }}
                                    onClick={handleBatchAssignToProject}
                                    disabled={isAssigningTasks || selectedTaskIdsForProject.size === 0}
                                >
                                    <FolderPlus size={15} />
                                    <span>
                                        {isAssigningTasks
                                            ? "กำลังย้าย..."
                                            : `ย้ายเข้าหมวดนี้ (${selectedTaskIdsForProject.size})`}
                                    </span>
                                </button>
                            </div>
                        </div>
                    </div>
                );
            })()}

            {/* Delete Confirmation Modal */}
            {taskToDelete && (
                <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-delete-title" onClick={() => setTaskToDelete(null)}>
                    <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="confirm-modal-header">
                            <div className="confirm-icon-wrap">
                                <Trash2 size={20} />
                            </div>
                            <h3 id="confirm-delete-title">ยืนยันการลบงาน</h3>
                        </div>
                        <div className="confirm-modal-body">
                            <p>คุณแน่ใจหรือไม่ว่าต้องการลบงานนี้? การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
                            <div className="confirm-task-preview">
                                "{taskToDelete.title}"
                            </div>
                        </div>
                        <div className="modal-actions">
                            <button type="button" className="btn-cancel" onClick={() => setTaskToDelete(null)}>
                                ยกเลิก
                            </button>
                            <button type="button" className="btn-danger" onClick={confirmDeleteTask}>
                                ยืนยันการลบ
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Clear Completed Confirmation Modal */}
            {showClearConfirm && (
                <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="confirm-clear-title" onClick={() => setShowClearConfirm(false)}>
                    <div className="confirm-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="confirm-modal-header">
                            <div className="confirm-icon-wrap">
                                <Trash2 size={20} />
                            </div>
                            <h3 id="confirm-clear-title">ยืนยันการล้างงานที่เสร็จแล้ว</h3>
                        </div>
                        <div className="confirm-modal-body">
                            <p>คุณต้องการลบงานที่ทำเสร็จแล้วทั้งหมด <strong>{counts.completed} รายการ</strong> ออกจากระบบใช่หรือไม่? การดำเนินการนี้ไม่สามารถย้อนกลับได้</p>
                        </div>
                        <div className="modal-actions">
                            <button type="button" className="btn-cancel" onClick={() => setShowClearConfirm(false)}>
                                ยกเลิก
                            </button>
                            <button type="button" className="btn-danger" onClick={handleClearCompleted}>
                                ยืนยันการล้าง ({counts.completed})
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Export & Backup Modal */}
            {showExportModal && (
                <div className="modal-backdrop" role="dialog" aria-modal="true" aria-labelledby="export-modal-title" onClick={() => setShowExportModal(false)}>
                    <div className="export-modal" onClick={(e) => e.stopPropagation()}>
                        <div className="confirm-modal-header">
                            <h3 id="export-modal-title">ส่งออก & นำเข้าข้อมูล</h3>
                            <button type="button" className="icon-action-btn" onClick={() => setShowExportModal(false)} title="ปิด" style={{ marginLeft: "auto" }}>
                                <X size={16} />
                            </button>
                        </div>
                        <div className="confirm-modal-body">
                            <p>ส่งออกรายการงาน ({todos.length} รายการ) หรือนำเข้าจากไฟล์สำรอง JSON:</p>
                        </div>
                        <div className="export-options">
                            <button type="button" className="export-opt-btn" onClick={handleExportCsv}>
                                <div className="export-opt-icon csv">
                                    <FileSpreadsheet size={20} />
                                </div>
                                <div className="export-opt-info">
                                    <h4>ส่งออก CSV (สำหรับ Excel / Google Sheets)</h4>
                                    <p>รองรับภาษาไทย (UTF-8 BOM) เปิดใน Microsoft Excel ได้สมบูรณ์</p>
                                </div>
                            </button>
                            <button type="button" className="export-opt-btn" onClick={handleExportJson}>
                                <div className="export-opt-icon">
                                    <FileCode size={20} />
                                </div>
                                <div className="export-opt-info">
                                    <h4>ส่งออก JSON (ไฟล์สำรองข้อมูล)</h4>
                                    <p>โครงสร้างข้อมูลมาตรฐาน สำหรับสำรองหรือนำเข้ากลับมาภายหลัง</p>
                                </div>
                            </button>
                            <div className="import-divider">หรือนำเข้าข้อมูลกลับ</div>
                            <input
                                ref={importFileRef}
                                type="file"
                                accept=".json,application/json"
                                style={{ display: "none" }}
                                onChange={handleImportJson}
                            />
                            <button
                                type="button"
                                className="export-opt-btn import-opt"
                                onClick={() => importFileRef.current?.click()}
                                disabled={isImporting}
                            >
                                <div className="export-opt-icon import">
                                    <Upload size={20} />
                                </div>
                                <div className="export-opt-info">
                                    <h4>{isImporting ? "กำลังนำเข้าข้อมูล..." : "นำเข้าจากไฟล์ JSON Backup"}</h4>
                                    <p>เลือกไฟล์ .json ที่เคยส่งออกไว้เพื่อเพิ่มรายการงานกลับเข้าสู่ระบบ</p>
                                </div>
                            </button>
                        </div>
                        <div className="modal-actions">
                            <button type="button" className="btn-cancel" onClick={() => setShowExportModal(false)}>
                                ปิดหน้าต่าง
                            </button>
                        </div>
                    </div>
                </div>
            )}

            <footer className="app-footer">
                <span>Smart Todo</span>
                <span className="footer-sep" aria-hidden="true">·</span>
                <span className="footer-shortcuts">
                    คีย์ลัด: <kbd className="kbd-hint">/</kbd> ค้นหา · <kbd className="kbd-hint">N</kbd> เพิ่มงาน · <kbd className="kbd-hint">Ctrl+Enter</kbd> บันทึก · <kbd className="kbd-hint">Esc</kbd> ปิดหน้าต่าง
                </span>
            </footer>
            {currentView !== "profile" && !hasOverlayOpen && (
                <button
                    type="button"
                    className="mobile-fab-add"
                    onClick={() => setShowCreateModal(true)}
                    aria-label="เพิ่มงานใหม่"
                    title="เพิ่มงานใหม่"
                >
                    <Plus size={24} strokeWidth={2.5} />
                </button>
            )}
            </main>
        </div>
    );
}
