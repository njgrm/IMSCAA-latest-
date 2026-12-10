-- Mobile notifications (Fix 3): in-app alert feed + Expo push tokens.
-- Safe to run repeatedly.

CREATE TABLE IF NOT EXISTS push_tokens (
  token_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  club_id INT NOT NULL,
  user_id INT NOT NULL,
  expo_token VARCHAR(191) NOT NULL,
  platform VARCHAR(16) NOT NULL DEFAULT 'android',
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (token_id),
  UNIQUE KEY uk_push_token (expo_token),
  KEY idx_push_token_user (user_id),
  CONSTRAINT fk_push_token_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_push_token_club FOREIGN KEY (club_id) REFERENCES club (club_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS app_notifications (
  notification_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  club_id INT NOT NULL,
  user_id INT NOT NULL,
  kind VARCHAR(40) NOT NULL,
  title VARCHAR(160) NOT NULL,
  body VARCHAR(500) NOT NULL,
  link VARCHAR(191) DEFAULT NULL,
  is_read TINYINT(1) NOT NULL DEFAULT 0,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (notification_id),
  KEY idx_notification_user (user_id, is_read, created_at),
  CONSTRAINT fk_notification_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_notification_club FOREIGN KEY (club_id) REFERENCES club (club_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
