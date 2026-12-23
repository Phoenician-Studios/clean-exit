-- The seeded Renter: a Texas Move 45 days out, plus an earlier Move that is closed.
-- Dates are relative to today so the data never goes stale. Every other lane builds and
-- tests against this, and test sign-in (POST /api/v1/test/sign-in) signs in as this Renter.
-- Load with: pnpm db:reset. Each statement ends with a semicolon at the end of a line.

DELETE FROM renter WHERE id = 'seed-renter';

INSERT INTO renter (id, name, email, email_verified, created_at, updated_at, time_zone, quiet_from, quiet_until)
VALUES ('seed-renter', 'Test Renter', 'test.renter@example.com', 1, unixepoch('now') * 1000, unixepoch('now') * 1000, 'America/Chicago', '21:00', '08:00');

INSERT INTO reminder_channel (id, renter_id, kind, endpoint)
VALUES ('seed-channel-email', 'seed-renter', 'email', 'test.renter@example.com');

-- The active Move: Moving Day is 45 days from today, from Austin to Dallas.
INSERT INTO move (id, renter_id, moving_day, status, has_pets, distance_over_100_miles, budget_cents)
VALUES ('seed-move', 'seed-renter', date('now', '+45 days'), 'planning', 1, 1, 250000);

INSERT INTO home (id, move_id, role, address, lat, lng, state) VALUES
  ('seed-home-old', 'seed-move', 'old', '1200 Example St, Apt 4B, Austin, TX 78701', 30.2672, -97.7431, 'TX'),
  ('seed-home-new', 'seed-move', 'new', '800 Sample Ave, Dallas, TX 75201', 32.7767, -96.797, 'TX');

-- All six Lease Answers. The walkthrough answer is "not stated", to exercise that path.
INSERT INTO lease_answer (id, move_id, question, value, not_stated) VALUES
  ('seed-answer-lease-end', 'seed-move', 'lease_end', json_quote(date('now', '+45 days')), 0),
  ('seed-answer-notice-days', 'seed-move', 'notice_days', '60', 0),
  ('seed-answer-notice-method', 'seed-move', 'notice_method', '"certified_mail"', 0),
  ('seed-answer-deposit', 'seed-move', 'deposit', '150000', 0),
  ('seed-answer-cleaning', 'seed-move', 'cleaning_rules', '{"rules":["carpet_cleaning"]}', 0),
  ('seed-answer-walkthrough', 'seed-move', 'walkthrough', NULL, 1);

-- Ten Tasks across every status. Due dates are Moving Day plus the offset, so they agree
-- with the anchors (the lease ends on Moving Day here).
INSERT INTO task (id, move_id, template_id, origin, title, why, how_to, anchor, offset_days, due_date, date_source, optional, status, snoozed_until, edited_by_renter) VALUES
  ('seed-task-notice', 'seed-move', 'send_notice', 'rule', 'Give your landlord written notice', 'Your lease asks for 60 days of written notice.', 'Send it by certified mail and keep the receipt.', 'lease_end', -63, date('now', '-18 days'), '{"kind":"lease_answer","key":"notice_days"}', 0, 'done', NULL, 0),
  ('seed-task-movers', 'seed-move', 'book_movers', 'rule', 'Book movers or a truck', 'Long-distance movers need more notice.', 'Get three Quotes and book the one that fits your budget.', 'moving_day', -30, date('now', '+15 days'), '{"kind":"move_fact","key":"distance_over_100_miles"}', 0, 'open', NULL, 0),
  ('seed-task-utilities', 'seed-move', 'set_up_utilities', 'core', 'Switch over your utilities and internet', 'So nothing is billed to you after you leave.', 'Schedule service to stop the day after you hand back the keys.', 'moving_day', -14, date('now', '+34 days'), '{"kind":"default"}', 0, 'snoozed', date('now', '+34 days'), 1),
  ('seed-task-declutter', 'seed-move', 'declutter', 'library', 'Sell or donate what you won''t move', 'Fewer things means a cheaper, faster move.', 'Start with furniture and big items, since they take longest to sell.', 'moving_day', -50, date('now', '-5 days'), '{"kind":"default"}', 1, 'open', NULL, 0),
  ('seed-task-mail', 'seed-move', 'forward_mail', 'core', 'Forward your mail', 'So nothing important goes to your old address.', 'Set up forwarding with USPS online.', 'moving_day', -7, date('now', '+38 days'), '{"kind":"default"}', 0, 'open', NULL, 0),
  ('seed-task-clean', 'seed-move', 'clean_to_standard', 'core', 'Clean to your lease''s move-out standard', 'Cleaning is the most common deduction.', 'Your lease also asks for carpet cleaning.', 'move_out', -1, date('now', '+44 days'), '{"kind":"default"}', 0, 'open', NULL, 0),
  ('seed-task-photos', 'seed-move', 'move_out_photos', 'core', 'Photograph every room', 'Dated photos are your proof of the home''s condition.', 'Take wide shots of every room, then close-ups of anything worn.', 'move_out', 0, date('now', '+45 days'), '{"kind":"default"}', 0, 'open', NULL, 0),
  ('seed-task-walkthrough', 'seed-move', 'walkthrough', 'core', 'Ask your landlord for a walkthrough', 'Your lease doesn''t say whether one is required.', 'Schedule it for your last day, after cleaning.', 'move_out', 0, date('now', '+45 days'), '{"kind":"default"}', 0, 'open', NULL, 0),
  ('seed-task-keys', 'seed-move', 'return_keys', 'core', 'Return your keys and give your forwarding address', 'In Texas, the landlord doesn''t have to return your deposit until you give a forwarding address in writing.', 'Hand back every key and get a receipt.', 'move_out', 0, date('now', '+45 days'), '{"kind":"default"}', 0, 'open', NULL, 0),
  ('seed-task-vet', 'seed-move', 'pet_vet_records', 'library', 'Get copies of your pet''s vet records', 'Your new vet and some landlords will ask for them.', 'Ask your vet to email the records.', 'moving_day', -21, date('now', '+24 days'), '{"kind":"default"}', 1, 'dismissed', NULL, 0),
  ('seed-task-custom', 'seed-move', NULL, 'custom', 'Return the cable box', 'The provider charges if it isn''t returned.', 'Drop it at the store on Lamar.', 'moving_day', -3, date('now', '+42 days'), '{"kind":"default"}', 0, 'open', NULL, 1);

-- One Reminder that is due now, for the cron to pick up.
INSERT INTO reminder (id, move_id, task_id, fire_at, channel, status) VALUES
  ('seed-reminder-due', 'seed-move', 'seed-task-movers', strftime('%Y-%m-%dT%H:%M:%fZ', 'now', '-5 minutes'), 'email', 'scheduled');

-- A closed Move from last year: moved out 60 days ago, Deposit partly returned.
INSERT INTO move (id, renter_id, moving_day, status, has_pets, distance_over_100_miles, budget_cents)
VALUES ('seed-move-closed', 'seed-renter', date('now', '-60 days'), 'closed', 0, 0, NULL);

INSERT INTO home (id, move_id, role, address, state) VALUES
  ('seed-home-closed-old', 'seed-move-closed', 'old', '55 Earlier Rd, Austin, TX 78702', 'TX'),
  ('seed-home-closed-new', 'seed-move-closed', 'new', '1200 Example St, Apt 4B, Austin, TX 78701', 'TX');

INSERT INTO deposit_case (id, move_id, amount_cents, moved_out_on, due_by, received_cents, received_on, status)
VALUES ('seed-deposit-closed', 'seed-move-closed', 120000, date('now', '-60 days'), date('now', '-30 days'), 90000, date('now', '-35 days'), 'received');
