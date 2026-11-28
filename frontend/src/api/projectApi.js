import { ApiError } from "./taskApi.js";

const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || "http://localhost:3000/api")
    .replace(/\/+$/, "");
const PROJECTS_URL = `${API_BASE_URL}/projects`;

async function request(url, options = {}) {
    let response;
    try {
        response = await fetch(url, {
            credentials: "include",
            ...options,
            headers: {
                Accept: "application/json",
                ...(options.body ? { "Content-Type": "application/json" } : {}),
                ...options.headers,
            },
        });
    } catch (error) {
        if (error.name === "AbortError") throw error;
        throw new ApiError("เชื่อมต่อเซิร์ฟเวอร์ไม่ได้ กรุณาตรวจสอบเครือข่ายแล้วลองอีกครั้ง", 0);
    }

    if (!response.ok) {
        let message = `API request failed (${response.status})`;
        try {
            const details = await response.json();
            if (typeof details?.error?.message === "string") message = details.error.message;
            else if (typeof details?.message === "string") message = details.message;
        } catch {
            // Keep status-based message
        }
        throw new ApiError(message, response.status);
    }

    if (response.status === 204) return null;
    return response.json();
}

export async function listProjects({ signal } = {}) {
    const result = await request(PROJECTS_URL, { signal });
    return Array.isArray(result?.data) ? result.data : [];
}

export async function createProject({ name, description = null }, { signal } = {}) {
    const result = await request(PROJECTS_URL, {
        method: "POST",
        signal,
        body: JSON.stringify({ name, description }),
    });
    return result?.data;
}

export async function updateProject(projectId, changes, { signal } = {}) {
    const result = await request(`${PROJECTS_URL}/${encodeURIComponent(projectId)}`, {
        method: "PATCH",
        signal,
        body: JSON.stringify(changes),
    });
    return result?.data;
}

export async function deleteProject(projectId, { signal } = {}) {
    return request(`${PROJECTS_URL}/${encodeURIComponent(projectId)}`, {
        method: "DELETE",
        signal,
    });
}
