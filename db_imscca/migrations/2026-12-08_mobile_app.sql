-- Mobile application support: bearer tokens + payment proof uploads.
-- Applied by scripts/seed-demo.php and safe to run repeatedly.

CREATE TABLE IF NOT EXISTS mobile_api_tokens (
  token_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  club_id INT NOT NULL,
  user_id INT NOT NULL,
  token_hash CHAR(64) NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  last_used_at DATETIME DEFAULT NULL,
  expires_at DATETIME NOT NULL,
  revoked_at DATETIME DEFAULT NULL,
  PRIMARY KEY (token_id),
  UNIQUE KEY uk_mobile_token_hash (token_hash),
  KEY idx_mobile_token_user (user_id),
  KEY idx_mobile_token_expiry (expires_at),
  CONSTRAINT fk_mobile_token_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_mobile_token_club FOREIGN KEY (club_id) REFERENCES club (club_id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

CREATE TABLE IF NOT EXISTS payment_proofs (
  proof_id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  club_id INT NOT NULL,
  user_id INT NOT NULL,
  transaction_id INT NOT NULL,
  requirement_id INT NOT NULL,
  file_path VARCHAR(255) NOT NULL,
  mime_type VARCHAR(40) NOT NULL,
  note VARCHAR(500) DEFAULT NULL,
  status ENUM('pending','verified','rejected') NOT NULL DEFAULT 'pending',
  reviewed_by INT DEFAULT NULL,
  reviewed_at DATETIME DEFAULT NULL,
  review_note VARCHAR(500) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (proof_id),
  KEY idx_proofs_club_status (club_id, status),
  KEY idx_proofs_user (user_id),
  KEY idx_proofs_transaction (transaction_id),
  CONSTRAINT fk_proofs_club FOREIGN KEY (club_id) REFERENCES club (club_id) ON DELETE CASCADE,
  CONSTRAINT fk_proofs_user FOREIGN KEY (user_id) REFERENCES users (user_id) ON DELETE CASCADE,
  CONSTRAINT fk_proofs_transaction FOREIGN KEY (transaction_id) REFERENCES transactions (transaction_id) ON DELETE CASCADE,
  CONSTRAINT fk_proofs_requirement FOREIGN KEY (requirement_id) REFERENCES requirements (requirement_id) ON DELETE CASCADE,
  CONSTRAINT fk_proofs_reviewer FOREIGN KEY (reviewed_by) REFERENCES users (user_id) ON DELETE SET NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;
