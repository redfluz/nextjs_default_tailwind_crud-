ALTER TABLE messages
    ADD COLUMN attachment VARCHAR(255) NULL AFTER message,
    ADD COLUMN attachment_type VARCHAR(20) NULL AFTER attachment,
    ADD COLUMN original_name VARCHAR(255) NULL AFTER attachment_type;
