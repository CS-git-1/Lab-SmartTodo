import sql from 'mssql';
import { getPool } from '../config/database.js';

const projectDtoSql = `ProjectId AS id, Name AS name, Description AS description,
    IsArchived AS isArchived, CreatedAt AS createdAt, UpdatedAt AS updatedAt`;

const insertedProjectDtoSql = `INSERTED.ProjectId AS id, INSERTED.Name AS name,
    INSERTED.Description AS description, INSERTED.IsArchived AS isArchived,
    INSERTED.CreatedAt AS createdAt, INSERTED.UpdatedAt AS updatedAt`;

export async function findProjectsByUser(userId) {
    const pool = await getPool();
    const result = await pool.request()
        .input('userId', sql.UniqueIdentifier, userId)
        .query(`SELECT ${projectDtoSql}
                FROM dbo.Projects
                WHERE UserId = @userId AND IsArchived = 0
                ORDER BY CreatedAt ASC, ProjectId ASC`);
    return result.recordset;
}

export async function createProjectRecord({ userId, name, description = null }) {
    const pool = await getPool();
    const result = await pool.request()
        .input('userId', sql.UniqueIdentifier, userId)
        .input('name', sql.NVarChar(150), name)
        .input('description', sql.NVarChar(2000), description)
        .query(`INSERT INTO dbo.Projects (UserId, Name, Description)
                OUTPUT ${insertedProjectDtoSql}
                VALUES (@userId, @name, @description)`);
    return result.recordset[0];
}

export async function updateProjectRecord(userId, projectId, { name, description }) {
    const pool = await getPool();
    const request = pool.request()
        .input('userId', sql.UniqueIdentifier, userId)
        .input('projectId', sql.UniqueIdentifier, projectId);
    const sets = [];
    if (name !== undefined) {
        request.input('name', sql.NVarChar(150), name);
        sets.push('Name = @name');
    }
    if (description !== undefined) {
        request.input('description', sql.NVarChar(2000), description);
        sets.push('Description = @description');
    }
    sets.push('UpdatedAt = SYSUTCDATETIME()');

    const result = await request.query(`UPDATE dbo.Projects
        SET ${sets.join(', ')}
        OUTPUT ${insertedProjectDtoSql}
        WHERE UserId = @userId AND ProjectId = @projectId AND IsArchived = 0`);
    return result.recordset[0] ?? null;
}

export async function deleteProjectRecord(userId, projectId) {
    const pool = await getPool();
    const transaction = new sql.Transaction(pool);
    await transaction.begin();
    try {
        await new sql.Request(transaction)
            .input('userId', sql.UniqueIdentifier, userId)
            .input('projectId', sql.UniqueIdentifier, projectId)
            .query('UPDATE dbo.Tasks SET ProjectId = NULL WHERE UserId = @userId AND ProjectId = @projectId');

        const deleted = await new sql.Request(transaction)
            .input('userId', sql.UniqueIdentifier, userId)
            .input('projectId', sql.UniqueIdentifier, projectId)
            .query('DELETE FROM dbo.Projects OUTPUT DELETED.ProjectId AS id WHERE UserId = @userId AND ProjectId = @projectId');

        await transaction.commit();
        return deleted.recordset.length > 0;
    } catch (error) {
        await transaction.rollback().catch(() => {});
        throw error;
    }
}
