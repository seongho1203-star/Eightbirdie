CREATE TABLE cutover_verifications(id INTEGER PRIMARY KEY CHECK(id=1),source_hash TEXT NOT NULL,checked_count INTEGER NOT NULL CHECK(checked_count>0),verified_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TRIGGER v2_freeze_club_state_update BEFORE UPDATE ON club_state WHEN EXISTS(SELECT 1 FROM safety_guard WHERE mode='live') BEGIN SELECT RAISE(ABORT,'V1 frozen for verified V2 cutover'); END;
--> statement-breakpoint
CREATE TRIGGER v2_freeze_club_state_insert BEFORE INSERT ON club_state WHEN EXISTS(SELECT 1 FROM safety_guard WHERE mode='live') BEGIN SELECT RAISE(ABORT,'V1 frozen for verified V2 cutover'); END;
--> statement-breakpoint
CREATE TRIGGER v2_freeze_club_state_delete BEFORE DELETE ON club_state WHEN EXISTS(SELECT 1 FROM safety_guard WHERE mode='live') BEGIN SELECT RAISE(ABORT,'V1 frozen for verified V2 cutover'); END;
--> statement-breakpoint
CREATE TRIGGER v2_freeze_push_subscriptions_update BEFORE UPDATE ON push_subscriptions WHEN EXISTS(SELECT 1 FROM safety_guard WHERE mode='live') BEGIN SELECT RAISE(ABORT,'V1 frozen for verified V2 cutover'); END;
--> statement-breakpoint
CREATE TRIGGER v2_freeze_push_subscriptions_insert BEFORE INSERT ON push_subscriptions WHEN EXISTS(SELECT 1 FROM safety_guard WHERE mode='live') BEGIN SELECT RAISE(ABORT,'V1 frozen for verified V2 cutover'); END;
--> statement-breakpoint
CREATE TRIGGER v2_freeze_push_subscriptions_delete BEFORE DELETE ON push_subscriptions WHEN EXISTS(SELECT 1 FROM safety_guard WHERE mode='live') BEGIN SELECT RAISE(ABORT,'V1 frozen for verified V2 cutover'); END;
