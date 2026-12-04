-- Create the application role when it is missing.
DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'elts_admin') THEN
        EXECUTE format('CREATE ROLE %I WITH LOGIN PASSWORD %L', 'elts_admin', 'root');
    END IF;
END;
$$;

-- Create custom enums if they do not exist
DO $$ BEGIN
    CREATE TYPE user_role AS ENUM ('Admin', 'Document_Clerk', 'Official', 'Private_Citizen');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

-- 1. USERS LAYER
CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    email VARCHAR(150) UNIQUE NOT NULL,
    username VARCHAR(50) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    role user_role NOT NULL DEFAULT 'Private_Citizen',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- 2. LEGISLATURE TERMS CONFIGURATION
CREATE TABLE IF NOT EXISTS legislatures (
    id SERIAL PRIMARY KEY,
    term_label VARCHAR(100) NOT NULL UNIQUE, -- e.g., '22ND SANGGUNIANG BAYAN (2025-2028)'
    is_active BOOLEAN DEFAULT FALSE,
    updated_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3. COMMITTEES REGISTRY
CREATE TABLE IF NOT EXISTS committees (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) UNIQUE NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 3A. CONFIGURABLE DOCUMENT TYPES
CREATE TABLE IF NOT EXISTS document_types (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE,
    description TEXT,
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

INSERT INTO document_types (name, description) VALUES
    ('Proposed Ordinance', NULL),
    ('Proposed Resolution', NULL),
    ('Committee Report', NULL),
    ('Communication', NULL),
    ('Petition', NULL)
ON CONFLICT (name) DO NOTHING;

-- 4. LEGISLATIVE TRACKING MATRIX
CREATE TABLE IF NOT EXISTS legislative_measures (
    id SERIAL PRIMARY KEY,
    tracking_number VARCHAR(50) NOT NULL,
    subject_text TEXT NOT NULL,
    date_received DATE NOT NULL,
    cr_number VARCHAR(50),
    committee_id INTEGER REFERENCES committees(id),
    joint_committee_id INTEGER REFERENCES committees(id),
    committee_hearing_date DATE,
    measure_type VARCHAR(20) DEFAULT NULL, -- 'ordinance' or 'resolution'
    ordinance_resolution_number VARCHAR(50) DEFAULT NULL,
    remarks TEXT,
    status VARCHAR(50),
    document_type_id INTEGER REFERENCES document_types(id) ON DELETE RESTRICT,
    is_enacted_in_session BOOLEAN NOT NULL DEFAULT FALSE,
    legislature_id INTEGER REFERENCES legislatures(id) NOT NULL,

    -- Storage system parameters for paths
    doc_received_url TEXT NULL,
    committee_report_url TEXT NULL,
    scanned_measure_url TEXT NULL,

    created_by INTEGER REFERENCES users(id),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_by INTEGER REFERENCES users(id),
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Legacy records need their actual receipt dates entered before this can be required.
ALTER TABLE legislative_measures
    ADD COLUMN IF NOT EXISTS date_received DATE;

ALTER TABLE legislative_measures
    ADD COLUMN IF NOT EXISTS joint_committee_id INTEGER REFERENCES committees(id);

ALTER TABLE legislative_measures
    ALTER COLUMN joint_committee_id DROP NOT NULL;

ALTER TABLE legislative_measures
    ADD COLUMN IF NOT EXISTS status VARCHAR(50);

ALTER TABLE legislative_measures
    ADD COLUMN IF NOT EXISTS document_type_id INTEGER REFERENCES document_types(id) ON DELETE RESTRICT;

ALTER TABLE legislative_measures
    ADD COLUMN IF NOT EXISTS is_enacted_in_session BOOLEAN NOT NULL DEFAULT FALSE;

ALTER TABLE legislative_measures
    ALTER COLUMN committee_id DROP NOT NULL,
    ALTER COLUMN joint_committee_id DROP NOT NULL,
    ALTER COLUMN committee_hearing_date DROP NOT NULL,
    ALTER COLUMN cr_number DROP NOT NULL;

-- Status changes are stored separately to preserve a complete audit trail.
CREATE TABLE IF NOT EXISTS document_history (
    id SERIAL PRIMARY KEY,
    document_id INTEGER NOT NULL REFERENCES legislative_measures(id) ON DELETE CASCADE,
    status VARCHAR(50) NOT NULL,
    remarks TEXT,
    created_by INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    effective_date DATE NOT NULL,
    updated_at TIMESTAMPTZ,
    CONSTRAINT document_history_status_check CHECK (status IN (
        'REFER_TO_COMMITTEE',
        'NOTED',
        'RETURNED_FOR_ENHANCEMENT',
        'PASSAGE_OF_ORDINANCE',
        'PASSAGE_OF_RESOLUTION',
        'FIRST_READING',
        'SECOND_READING',
        'THIRD_AND_FINAL_READING'
    ))
);

ALTER TABLE document_history
    ADD COLUMN IF NOT EXISTS effective_date DATE;

UPDATE document_history
SET effective_date = created_at::date
WHERE effective_date IS NULL;

ALTER TABLE document_history
    ALTER COLUMN effective_date SET NOT NULL;

-- Refresh the constraint on existing databases as well as newly created tables.
ALTER TABLE document_history
    DROP CONSTRAINT IF EXISTS document_history_status_check;

ALTER TABLE document_history
    ADD CONSTRAINT document_history_status_check CHECK (status IN (
        'REFER_TO_COMMITTEE',
        'NOTED',
        'RETURNED_FOR_ENHANCEMENT',
        'PASSAGE_OF_ORDINANCE',
        'PASSAGE_OF_RESOLUTION',
        'FIRST_READING',
        'SECOND_READING',
        'THIRD_AND_FINAL_READING'
    ));

CREATE INDEX IF NOT EXISTS idx_document_history_doc_created
    ON document_history (document_id, created_at DESC);

-- Indexes for lightning fast local data access lookups
CREATE INDEX IF NOT EXISTS idx_measures_legislature ON legislative_measures(legislature_id);
CREATE INDEX IF NOT EXISTS idx_measures_tracking ON legislative_measures(tracking_number);

GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO elts_admin;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO elts_admin;