-- Enable vector extension for future RAG capabilities
create extension if not exists vector;

-- 1. Conversations Table
-- Stores the high-level state of each chat session
create table if not exists conversations (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz default now(),
  updated_at timestamptz default now(),
  status text check (status in ('active', 'waiting_user', 'closed', 'archived', 'escalated')) default 'active',
  priority text check (priority in ('low', 'medium', 'high', 'urgent')) default 'medium',
  sentiment_score float default 0, -- Ranges from -1.0 (negative) to 1.0 (positive)
  summary text,
  metadata jsonb default '{}'::jsonb -- For storing user info like { "email": "...", "source": "web" }
);

-- 2. Messages Table
-- Stores individual messages within a conversation
create table if not exists messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid references conversations(id) on delete cascade not null,
  role text check (role in ('user', 'assistant', 'system', 'tool')) not null,
  content text not null,
  created_at timestamptz default now(),
  token_count int, -- Useful for cost tracking
  metadata jsonb default '{}'::jsonb -- { "latency_ms": 450, "model": "gpt-4o" }
);

-- 3. Tags Table
-- Flexible categorization for conversations (e.g., 'sales', 'support', 'technical')
create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  name text unique not null,
  color text default '#808080'
);

-- 4. Conversation Tags Junction Table
-- Many-to-many relationship between conversations and tags
create table if not exists conversation_tags (
  conversation_id uuid references conversations(id) on delete cascade,
  tag_id uuid references tags(id) on delete cascade,
  primary key (conversation_id, tag_id)
);

-- Create updated_at trigger for conversations
create or replace function update_updated_at_column()
returns trigger as $$
begin
    new.updated_at = now();
    return new;
end;
$$ language 'plpgsql';

create trigger update_conversations_updated_at
    before update on conversations
    for each row
    execute procedure update_updated_at_column();

-- Indexes for performance
create index if not exists idx_conversations_status on conversations(status);
create index if not exists idx_conversations_created_at on conversations(created_at);
create index if not exists idx_messages_conversation_id on messages(conversation_id);
create index if not exists idx_conversation_tags_tag_id on conversation_tags(tag_id);
