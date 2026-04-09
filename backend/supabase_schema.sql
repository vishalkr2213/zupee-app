-- Katha Supabase Schema
-- Story Graph Database Structure

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Users table
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    username VARCHAR(50) UNIQUE NOT NULL,
    language VARCHAR(10) NOT NULL, -- Language code (hi, bn, ta, te, mr, gu, kn, ml)
    avatar_url TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Kathas (Stories) table
CREATE TABLE kathas (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    title VARCHAR(200) NOT NULL,
    cover_image_url TEXT,
    description TEXT,
    created_by UUID NOT NULL REFERENCES users(id),
    language VARCHAR(10) NOT NULL,
    is_active BOOLEAN DEFAULT true,
    view_count INTEGER DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Branches (Story segments) table
CREATE TABLE branches (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    katha_id UUID NOT NULL REFERENCES kathas(id) ON DELETE CASCADE,
    parent_branch_id UUID REFERENCES branches(id), -- Self-referencing for story tree
    user_id UUID NOT NULL REFERENCES users(id),
    audio_url TEXT NOT NULL,
    transcription TEXT,
    content TEXT NOT NULL, -- The actual story text
    branch_type VARCHAR(20) NOT NULL CHECK (branch_type IN ('user', 'ai_suggestion', 'canon')),
    ai_style VARCHAR(20) CHECK (ai_style IN ('dramatic', 'funny', 'suspenseful')),
    votes INTEGER DEFAULT 0,
    duration_seconds INTEGER, -- Audio duration
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Votes table (for community voting)
CREATE TABLE votes (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    branch_id UUID NOT NULL REFERENCES branches(id),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, branch_id) -- One vote per user per branch
);

-- Contributions table (track user participation)
CREATE TABLE contributions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID NOT NULL REFERENCES users(id),
    katha_id UUID NOT NULL REFERENCES kathas(id),
    branch_count INTEGER DEFAULT 1,
    total_votes_received INTEGER DEFAULT 0,
    first_contribution TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_contribution TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, katha_id)
);

-- Indexes for performance
CREATE INDEX idx_kathas_created_by ON kathas(created_by);
CREATE INDEX idx_kathas_language ON kathas(language);
CREATE INDEX idx_kathas_is_active ON kathas(is_active);
CREATE INDEX idx_kathas_created_at ON kathas(created_at DESC);

CREATE INDEX idx_branches_katha_id ON branches(katha_id);
CREATE INDEX idx_branches_parent_branch_id ON branches(parent_branch_id);
CREATE INDEX idx_branches_user_id ON branches(user_id);
CREATE INDEX idx_branches_branch_type ON branches(branch_type);
CREATE INDEX idx_branches_votes ON branches(votes DESC);
CREATE INDEX idx_branches_created_at ON branches(created_at DESC);

CREATE INDEX idx_votes_user_id ON votes(user_id);
CREATE INDEX idx_votes_branch_id ON branches(id);

CREATE INDEX idx_contributions_user_id ON contributions(user_id);
CREATE INDEX idx_contributions_katha_id ON contributions(katha_id);

-- RLS (Row Level Security) Policies
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE kathas ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches ENABLE ROW LEVEL SECURITY;
ALTER TABLE votes ENABLE ROW LEVEL SECURITY;
ALTER TABLE contributions ENABLE ROW LEVEL SECURITY;

-- Users can read their own profile
CREATE POLICY "Users can view own profile" ON users
    FOR SELECT USING (auth.uid()::text = id::text);

-- Anyone can read active kathas
CREATE POLICY "Anyone can view active kathas" ON kathas
    FOR SELECT USING (is_active = true);

-- Anyone can read branches
CREATE POLICY "Anyone can view branches" ON branches
    FOR SELECT USING (is_active = true);

-- Users can vote for branches
CREATE POLICY "Users can vote" ON votes
    FOR INSERT WITH CHECK (auth.uid()::text = user_id::text);

-- Users can view their own votes
CREATE POLICY "Users can view own votes" ON votes
    FOR SELECT USING (auth.uid()::text = user_id::text);

-- Functions for automatic updates
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers for updated_at
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_kathas_updated_at BEFORE UPDATE ON kathas
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_branches_updated_at BEFORE UPDATE ON branches
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Function to update vote count on branches
CREATE OR REPLACE FUNCTION update_branch_vote_count()
RETURNS TRIGGER AS $$
BEGIN
    IF TG_OP = 'INSERT' THEN
        UPDATE branches SET votes = votes + 1 WHERE id = NEW.branch_id;
        RETURN NEW;
    ELSIF TG_OP = 'DELETE' THEN
        UPDATE branches SET votes = votes - 1 WHERE id = OLD.branch_id;
        RETURN OLD;
    END IF;
    RETURN NULL;
END;
$$ LANGUAGE plpgsql;

-- Trigger for vote count updates
CREATE TRIGGER update_vote_count
    AFTER INSERT OR DELETE ON votes
    FOR EACH ROW EXECUTE FUNCTION update_branch_vote_count();

-- Function to get canon branch for a katha
CREATE OR REPLACE FUNCTION get_canon_branch(katha_uuid UUID)
RETURNS UUID AS $$
DECLARE
    canon_branch_id UUID;
BEGIN
    SELECT id INTO canon_branch_id 
    FROM branches 
    WHERE katha_id = katha_uuid AND branch_type = 'canon'
    ORDER BY votes DESC, created_at DESC
    LIMIT 1;
    
    RETURN canon_branch_id;
END;
$$ LANGUAGE plpgsql;

-- Sample data for testing
INSERT INTO users (username, language) VALUES 
('chai_wallah', 'hi'),
('storyteller', 'bn'),
('bollywood_fan', 'mr');

INSERT INTO kathas (title, created_by, language) VALUES 
('The Missing Chai Wallah', (SELECT id FROM users WHERE username = 'chai_wallah'), 'hi'),
('Bengal''s Mystery', (SELECT id FROM users WHERE username = 'storyteller'), 'bn'),
('Mumbai Dreams', (SELECT id FROM users WHERE username = 'bollywood_fan'), 'mr');

-- Insert some sample branches
INSERT INTO branches (katha_id, user_id, audio_url, content, branch_type) VALUES 
((SELECT id FROM kathas WHERE title = 'The Missing Chai Wallah'), 
 (SELECT id FROM users WHERE username = 'chai_wallah'), 
 'https://example.com/audio1.mp3', 
 'Every morning at 6 AM, Ramesh would set up his chai stall on the corner of Colaba Causeway...', 
 'user'),
((SELECT id FROM kathas WHERE title = 'The Missing Chai Wallah'), 
 (SELECT id FROM users WHERE username = 'chai_wallah'), 
 'https://example.com/audio2.mp3', 
 'But today was different. The stall was empty, and a mysterious note lay where his kettle should be...', 
 'user');
