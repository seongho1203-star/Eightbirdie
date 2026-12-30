ALTER TABLE safety_guard RENAME TO safety_guard_previous;
--> statement-breakpoint
CREATE TABLE safety_guard(id INTEGER PRIMARY KEY CHECK(id=1),instance_id TEXT NOT NULL,mode TEXT NOT NULL CHECK(mode IN ('test','live')));
--> statement-breakpoint
INSERT INTO safety_guard(id,instance_id,mode) SELECT id,instance_id,mode FROM safety_guard_previous;
--> statement-breakpoint
DROP TABLE safety_guard_previous;
