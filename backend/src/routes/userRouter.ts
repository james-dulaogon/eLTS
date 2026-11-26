import express, { Response } from 'express';
import bcrypt from 'bcrypt';
import pool from '../config/db';
import { authenticateToken, authorizeRoles, AuthenticatedRequest } from '../middleware/authMiddleware';

const router = express.Router();

// 1. FETCH ALL USER ACCOUNTS (Exclusive to Admin)
router.get(
  '/',
  authenticateToken,
  authorizeRoles('Admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    try {
      const userListQuery = `
        SELECT 
          id, 
          name, 
          email, 
          username, 
          role,
          is_active, 
          created_at 
        FROM users 
        ORDER BY role ASC, name ASC;
      `;
      const result = await pool.query(userListQuery);
      return res.status(200).json(result.rows);
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }
);

// 2. CREATE A NEW USER ACCOUNT (Exclusive to Admin)
router.post(
  '/',
  authenticateToken,
  authorizeRoles('Admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    const { name, email, username, password, role } = req.body;

    // Validate structural requirements
    if (!name || !email || !username || !password || !role) {
      return res.status(400).json({ error: 'Validation Error: All user configuration fields are mandatory.' });
    }

    // Validate role constraint choices against enum types
    const validRoles = ['Admin', 'Document_Clerk', 'Official', 'Private_Citizen'];
    if (!validRoles.includes(role)) {
      return res.status(400).json({ error: 'Validation Error: Invalid role category specified.' });
    }

    try {
      // Hash the password securely via bcrypt before saving to PostgreSQL
      const salt = await bcrypt.genSalt(10);
      const passwordHash = await bcrypt.hash(password, salt);

      const insertUserQuery = `
        INSERT INTO users (name, email, username, password_hash, role)
        VALUES ($1, $2, $3, $4, $5::user_role)
        RETURNING id, name, email, username, role, created_at;
      `;

      const result = await pool.query(insertUserQuery, [
        name.trim(),
        email.trim().toLowerCase(),
        username.trim().toLowerCase(),
        passwordHash,
        role
      ]);

      return res.status(201).json({
        message: 'User account created successfully inside repository registries.',
        user: result.rows[0]
      });
    } catch (error: any) {
      // Catch unique violation error code (e.g. duplicate username or email)
      if (error.code === '23505') {
        return res.status(400).json({ error: 'System Constraint Conflict: This username or email address is already registered.' });
      }
      return res.status(500).json({ error: error.message });
    }
  }
);

router.put(
  '/:id',
  authenticateToken,
  authorizeRoles('Admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;
    const { name, email, username, role, password } = req.body;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: 'Invalid user ID parameter.' });
    }

    const validRoles = ['Admin', 'Document_Clerk', 'Official', 'Private_Citizen'];
    if (!name || !email || !username || !validRoles.includes(role)) {
      return res.status(400).json({ error: 'Missing or invalid user fields.' });
    }

    try {
      let query = `UPDATE users SET name = $1, email = $2, username = $3, role = $4::user_role`;
      const params: any[] = [name.trim(), email.trim().toLowerCase(), username.trim().toLowerCase(), role];

      if (password && password.trim() !== '') {
        const salt = await bcrypt.genSalt(10);
        const passwordHash = await bcrypt.hash(password, salt);
        params.push(passwordHash, parseInt(id, 10));
        query += `, password_hash = $5 WHERE id = $6 RETURNING id, name, email, username, role, is_active;`;
      } else {
        params.push(parseInt(id, 10));
        query += ` WHERE id = $5 RETURNING id, name, email, username, role, is_active;`;
      }

      const result = await pool.query(query, params);
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User account not found.' });
      }

      return res.status(200).json({ message: 'User account updated.', user: result.rows });
    } catch (error: any) {
      if (error.code === '23505') {
        return res.status(400).json({ error: 'Username or email is already taken.' });
      }
      return res.status(500).json({ error: error.message });
    }
  }
);

// 3. ADD: ADMIN TOGGLE USER ACTIVE / INACTIVE STATUS
router.patch(
  '/:id/status',
  authenticateToken,
  authorizeRoles('Admin'),
  async (req: AuthenticatedRequest, res: Response) => {
    const id = req.params.id as string;

    if (!id || isNaN(Number(id))) {
      return res.status(400).json({ error: 'Invalid user ID parameter.' });
    }

    if (req.user?.id === parseInt(id, 10)) {
      return res.status(400).json({ error: 'You cannot deactivate your own active Admin account.' });
    }

    try {
      const toggleQuery = `
        UPDATE users
        SET is_active = NOT COALESCE(is_active, TRUE)
        WHERE id = $1
        RETURNING id, name, is_active;
      `;
      const result = await pool.query(toggleQuery, [parseInt(id, 10)]);

      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'User account not found.' });
      }

      return res.status(200).json({
        message: `Account marked as ${result.rows[0].is_active ? 'Active' : 'Inactive'}.`,
        user: result.rows[0],
      });
    } catch (error: any) {
      return res.status(500).json({ error: error.message });
    }
  }
);

export default router;
