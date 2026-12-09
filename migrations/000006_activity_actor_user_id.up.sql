ALTER TABLE activity_log ADD COLUMN IF NOT EXISTS actor_user_id BIGINT NULL;

CREATE INDEX IF NOT EXISTS idx_activity_actor_user_id ON activity_log(actor_user_id);
