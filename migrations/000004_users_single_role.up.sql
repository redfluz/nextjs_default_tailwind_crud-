ALTER TABLE users ADD COLUMN role_id BIGINT NULL AFTER password;

UPDATE users u
JOIN role_user ru ON ru.user_id=u.id
SET u.role_id=ru.role_id;

ALTER TABLE users MODIFY role_id BIGINT NOT NULL;
ALTER TABLE users ADD CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles(id) ON DELETE RESTRICT;
DROP TABLE role_user;
