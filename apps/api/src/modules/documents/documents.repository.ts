import { pool } from "../../db/pool.js";

export interface DocumentRow {
  id: string;
  title: string;
  created_at: Date;
  updated_at: Date;
  active_version_number: number | null;
  latest_version_number: number | null;
  latest_size_bytes: number | null;
  latest_file_type: string | null;
  latest_run_status: string | null;
  latest_failure_code: string | null;
}

const SELECT_DOCUMENTS = `
  SELECT d.id, d.title, d.created_at, d.updated_at,
         av.version_number    AS active_version_number,
         lv.version_number    AS latest_version_number,
         lv.size_bytes::int   AS latest_size_bytes,
         lv.detected_type     AS latest_file_type,
         lr.status            AS latest_run_status,
         lr.failure_code      AS latest_failure_code
    FROM documents d
    LEFT JOIN document_versions av ON av.id = d.active_version_id
    LEFT JOIN LATERAL (
      SELECT v.id, v.version_number, v.size_bytes, v.detected_type
        FROM document_versions v
       WHERE v.document_id = d.id
       ORDER BY v.version_number DESC LIMIT 1
    ) lv ON true
    LEFT JOIN LATERAL (
      SELECT r.status, r.failure_code
        FROM ingestion_runs r
       WHERE r.version_id = lv.id
       ORDER BY r.run_seq DESC LIMIT 1
    ) lr ON true
   WHERE d.user_id = $1 AND d.status = 'active'`;

export async function listDocumentRows(userId: string): Promise<DocumentRow[]> {
  const { rows } = await pool.query<DocumentRow>(`${SELECT_DOCUMENTS} ORDER BY d.created_at DESC`, [userId]);
  return rows;
}

export async function getDocumentRow(userId: string, documentId: string): Promise<DocumentRow | null> {
  const { rows } = await pool.query<DocumentRow>(`${SELECT_DOCUMENTS} AND d.id = $2`, [userId, documentId]);
  return rows[0] ?? null;
}

export async function documentExistsForUser(userId: string, documentId: string): Promise<boolean> {
  const { rowCount } = await pool.query(
    `SELECT 1 FROM documents WHERE id = $1 AND user_id = $2 AND status = 'active'`,
    [documentId, userId]
  );
  return (rowCount ?? 0) > 0;
}