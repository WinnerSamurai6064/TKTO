/* 
  THE KNIGHT OF ORDER - Database Schema (PostgreSQL)
*/

-- Organizations
CREATE TABLE organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Users
CREATE TABLE users (
    id SERIAL PRIMARY KEY,
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    real_name VARCHAR(255) NOT NULL,
    knight_title VARCHAR(255), -- Stage name
    gender VARCHAR(10) CHECK (gender IN ('male', 'female')),
    current_rank_id INTEGER NOT NULL DEFAULT 1,
    organization_id INTEGER REFERENCES organizations(id),
    role VARCHAR(20) DEFAULT 'member', -- 'member', 'admin', 'super_admin'
    is_verified BOOLEAN DEFAULT FALSE,
    verification_token VARCHAR(255),
    reset_token VARCHAR(255),
    reset_token_expiry TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Rank Definitions (Static data but stored for flexibility)
CREATE TABLE ranks (
    id SERIAL PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    level INTEGER NOT NULL,
    gender VARCHAR(10), -- 'male', 'female', or NULL for both
    branch VARCHAR(50), -- 'standard', 'bourgeoisie', 'high_knight_council'
    requirement_days INTEGER DEFAULT 0,
    UNIQUE(level, gender, branch)
);

-- Rank History
CREATE TABLE rank_history (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
    old_rank_id INTEGER REFERENCES ranks(id),
    new_rank_id INTEGER REFERENCES ranks(id),
    changed_by INTEGER REFERENCES users(id), -- Admin ID or NULL for system
    reason TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Title Choices (For branch decisions)
CREATE TABLE title_choices (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id) UNIQUE,
    choice VARCHAR(50) NOT NULL, -- 'bourgeoisie', 'high_knight_council'
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Certificates
CREATE TABLE certificates (
    id SERIAL PRIMARY KEY,
    serial_number VARCHAR(50) UNIQUE NOT NULL,
    user_id INTEGER REFERENCES users(id),
    rank_id INTEGER REFERENCES ranks(id),
    issue_date DATE NOT NULL,
    is_revoked BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Activity Log
CREATE TABLE activity_log (
    id SERIAL PRIMARY KEY,
    user_id INTEGER REFERENCES users(id),
    action VARCHAR(255) NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);

-- Admin Actions
CREATE TABLE admin_actions (
    id SERIAL PRIMARY KEY,
    admin_id INTEGER REFERENCES users(id),
    target_user_id INTEGER REFERENCES users(id),
    action_type VARCHAR(50) NOT NULL,
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP
);
