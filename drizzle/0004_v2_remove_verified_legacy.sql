CREATE TABLE IF NOT EXISTS v2_cutover_assertion(ok INTEGER NOT NULL CHECK(ok=1));
--> statement-breakpoint
INSERT INTO v2_cutover_assertion(ok) SELECT CASE WHEN EXISTS(SELECT 1 FROM cutover_verifications WHERE id=1 AND checked_count>=30) AND EXISTS(SELECT 1 FROM legacy_records l JOIN club_state c ON c.id=json_extract(l.payload_json,'$.id') WHERE l.source_key='original-club-state-row' AND c.data=json_extract(l.payload_json,'$.data') AND c.version=json_extract(l.payload_json,'$.version') AND c.updated_at=json_extract(l.payload_json,'$.updated_at')) AND EXISTS(SELECT 1 FROM legacy_records WHERE source_key='original-push-subscriptions' AND json_array_length(payload_json)=(SELECT COUNT(*) FROM push_subscriptions)) AND (SELECT COUNT(*) FROM members)=8 AND EXISTS(SELECT 1 FROM rounds WHERE seq=1 AND legacy_locked=1 AND status='finalized') THEN 1 ELSE 0 END;
--> statement-breakpoint
DROP TABLE club_state;
--> statement-breakpoint
DROP TABLE push_subscriptions;
--> statement-breakpoint
DROP TABLE v2_cutover_assertion;
