-- Backfill the unpaid obligation for every payer already assigned to a fee.
--
-- Before this fix, creating a fee requirement stored its payers only in
-- event_registrations. get_transaction.php reads transactions, so those fees
-- never reached the member's dashboard, Fees page, or receipt upload.
--
-- Safe to run repeatedly: transactions has UNIQUE (user_id, requirement_id),
-- and the duplicate branch leaves an existing (possibly paid) row untouched.

INSERT INTO transactions
  (user_id, requirement_id, amount_due, amount_paid, payment_status,
   payment_method, fee_description, due_date, verified_by, date_added)
SELECT er.user_id,
       r.requirement_id,
       r.amount_due,
       0,
       'unpaid',
       NULL,
       r.title,
       r.end_datetime,
       er.registered_by,
       NOW()
FROM event_registrations er
JOIN requirements r ON r.requirement_id = er.requirement_id
WHERE r.requirement_type = 'fee'
  AND er.status = 'registered'
ON DUPLICATE KEY UPDATE transaction_id = LAST_INSERT_ID(transaction_id);
