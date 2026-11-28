import {
    createProjectRecord,
    deleteProjectRecord,
    findProjectsByUser,
    updateProjectRecord,
} from '../repositories/projectRepository.js';
import { logServerError, sendApiError } from '../utils/apiError.js';

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const maxNameLength = 150;
const maxDescriptionLength = 2000;

export async function list(req, res) {
    try {
        const projects = await findProjectsByUser(req.auth.userId);
        return res.json({ success: true, data: projects });
    } catch (error) {
        logServerError('Failed to list projects', error);
        return sendApiError(res, 500, 'INTERNAL_SERVER_ERROR', 'โหลดหมวดหมู่ไม่สำเร็จ');
    }
}

export async function create(req, res) {
    const rawName = req.body?.name;
    const rawDescription = req.body?.description;
    if (typeof rawName !== 'string' || !rawName.trim() || rawName.trim().length > maxNameLength) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'กรุณาระบุชื่อหมวดหมู่ 1–150 ตัวอักษร');
    }
    if (rawDescription !== undefined && rawDescription !== null && (typeof rawDescription !== 'string' || rawDescription.length > maxDescriptionLength)) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'คำอธิบายต้องไม่เกิน 2,000 ตัวอักษร');
    }

    try {
        const created = await createProjectRecord({
            userId: req.auth.userId,
            name: rawName.trim(),
            description: rawDescription ? rawDescription.trim() : null,
        });
        return res.status(201).json({ success: true, data: created });
    } catch (error) {
        logServerError('Failed to create project', error);
        return sendApiError(res, 500, 'INTERNAL_SERVER_ERROR', 'สร้างหมวดหมู่ไม่สำเร็จ');
    }
}

export async function update(req, res) {
    const { projectId } = req.params;
    if (!uuidPattern.test(projectId)) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'รหัสหมวดหมู่ไม่ถูกต้อง');
    }

    const changes = {};
    if (req.body?.name !== undefined) {
        if (typeof req.body.name !== 'string' || !req.body.name.trim() || req.body.name.trim().length > maxNameLength) {
            return sendApiError(res, 400, 'VALIDATION_ERROR', 'กรุณาระบุชื่อหมวดหมู่ 1–150 ตัวอักษร');
        }
        changes.name = req.body.name.trim();
    }
    if (req.body?.description !== undefined) {
        if (req.body.description !== null && (typeof req.body.description !== 'string' || req.body.description.length > maxDescriptionLength)) {
            return sendApiError(res, 400, 'VALIDATION_ERROR', 'คำอธิบายต้องไม่เกิน 2,000 ตัวอักษร');
        }
        changes.description = req.body.description ? req.body.description.trim() : null;
    }

    if (Object.keys(changes).length === 0) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'ไม่มีข้อมูลที่ต้องการแก้ไข');
    }

    try {
        const updated = await updateProjectRecord(req.auth.userId, projectId, changes);
        if (!updated) {
            return sendApiError(res, 404, 'NOT_FOUND', 'ไม่พบหมวดหมู่นี้');
        }
        return res.json({ success: true, data: updated });
    } catch (error) {
        logServerError('Failed to update project', error);
        return sendApiError(res, 500, 'INTERNAL_SERVER_ERROR', 'แก้ไขหมวดหมู่ไม่สำเร็จ');
    }
}

export async function remove(req, res) {
    const { projectId } = req.params;
    if (!uuidPattern.test(projectId)) {
        return sendApiError(res, 400, 'VALIDATION_ERROR', 'รหัสหมวดหมู่ไม่ถูกต้อง');
    }

    try {
        const deleted = await deleteProjectRecord(req.auth.userId, projectId);
        if (!deleted) {
            return sendApiError(res, 404, 'NOT_FOUND', 'ไม่พบหมวดหมู่นี้');
        }
        return res.status(204).end();
    } catch (error) {
        logServerError('Failed to delete project', error);
        return sendApiError(res, 500, 'INTERNAL_SERVER_ERROR', 'ลบหมวดหมู่ไม่สำเร็จ');
    }
}
