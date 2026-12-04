import express, { Response } from "express";
import pool from "../config/db";
import {
  authenticateToken,
  authorizeRoles,
  AuthenticatedRequest,
} from "../middleware/authMiddleware";

const router = express.Router();

const parseId = (value: unknown): number | null => {
  if (typeof value !== "string" || !/^\d+$/.test(value)) return null;
  const id = Number(value);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
};

router.get(
  "/",
  authenticateToken,
  authorizeRoles("Admin", "Document_Clerk", "Official"),
  async (req: express.Request, res: Response) => {
    try {
      const activeOnly = req.query.activeOnly === "true";
      const result = await pool.query(
        `SELECT id, name, description, is_active, created_at
         FROM document_types
         ${activeOnly ? "WHERE is_active = TRUE" : ""}
         ORDER BY name ASC`,
      );
      return res.status(200).json(result.rows);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  },
);

router.post(
  "/",
  authenticateToken,
  authorizeRoles("Admin"),
  async (req: AuthenticatedRequest, res: Response) => {
    const { name, description } = req.body;
    if (
      typeof name !== "string" ||
      !name.trim() ||
      (description !== undefined &&
        description !== null &&
        typeof description !== "string")
    ) {
      return res.status(400).json({
        error: "A non-blank name and optional string description are required.",
      });
    }

    try {
      const result = await pool.query(
        `INSERT INTO document_types (name, description)
         VALUES ($1, $2)
         RETURNING id, name, description, is_active, created_at`,
        [name.trim(), typeof description === "string" ? description.trim() || null : null],
      );
      return res.status(201).json(result.rows[0]);
    } catch (error: any) {
      if (error.code === "23505") {
        return res.status(409).json({ error: "That document type already exists." });
      }
      return res.status(500).json({ error: error.message });
    }
  },
);

router.put(
  "/:id",
  authenticateToken,
  authorizeRoles("Admin"),
  async (req: AuthenticatedRequest, res: Response) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: "Invalid document type ID." });
    }

    const { name, description, is_active } = req.body;
    if (
      (name !== undefined && (typeof name !== "string" || !name.trim())) ||
      (description !== undefined &&
        description !== null &&
        typeof description !== "string") ||
      (is_active !== undefined && typeof is_active !== "boolean")
    ) {
      return res.status(400).json({ error: "Invalid document type fields." });
    }

    const values: unknown[] = [];
    const assignments: string[] = [];
    if (name !== undefined) {
      values.push(name.trim());
      assignments.push(`name = $${values.length}`);
    }
    if (description !== undefined) {
      values.push(typeof description === "string" ? description.trim() || null : null);
      assignments.push(`description = $${values.length}`);
    }
    if (is_active !== undefined) {
      values.push(is_active);
      assignments.push(`is_active = $${values.length}`);
    }
    if (assignments.length === 0) {
      return res.status(400).json({ error: "No document type fields were provided." });
    }

    values.push(id);
    try {
      const result = await pool.query(
        `UPDATE document_types
         SET ${assignments.join(", ")}
         WHERE id = $${values.length}
         RETURNING id, name, description, is_active, created_at`,
        values,
      );
      if (result.rowCount === 0) {
        return res.status(404).json({ error: "Document type not found." });
      }
      return res.status(200).json(result.rows[0]);
    } catch (error: any) {
      if (error.code === "23505") {
        return res.status(409).json({ error: "That document type already exists." });
      }
      return res.status(500).json({ error: error.message });
    }
  },
);

router.delete(
  "/:id",
  authenticateToken,
  authorizeRoles("Admin"),
  async (req: AuthenticatedRequest, res: Response) => {
    const id = parseId(req.params.id);
    if (id === null) {
      return res.status(400).json({ error: "Invalid document type ID." });
    }

    try {
      const result = await pool.query(
        "DELETE FROM document_types WHERE id = $1 RETURNING id",
        [id],
      );
      if (result.rowCount === 0) {
        return res.status(404).json({ error: "Document type not found." });
      }
      return res.status(200).json({ message: "Document type deleted." });
    } catch (error: any) {
      if (error.code === "23503") {
        return res.status(409).json({
          error:
            "This document type is used by legislative measures. Deactivate it instead of deleting it.",
        });
      }
      return res.status(500).json({ error: error.message });
    }
  },
);

export default router;
