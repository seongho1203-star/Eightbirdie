PRAGMA foreign_keys=ON;
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS safety_guard(id INTEGER PRIMARY KEY CHECK(id=1),instance_id TEXT NOT NULL,mode TEXT NOT NULL CHECK(mode='test'));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS schema_versions(version INTEGER PRIMARY KEY,applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS members(id TEXT PRIMARY KEY CHECK(id IN ('g1','g2','g3','g4','g5','g6','g7','g8')),name TEXT NOT NULL UNIQUE,role TEXT NOT NULL CHECK(role IN ('member','admin')),enrollment_hash TEXT,password_hash TEXT,salt TEXT NOT NULL,revision INTEGER NOT NULL DEFAULT 0, CHECK((id='g3' AND role='admin') OR (id<>'g3' AND role='member')));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS sessions(token_hash TEXT PRIMARY KEY,member_id TEXT NOT NULL REFERENCES members(id),expires_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS auth_limits(id TEXT PRIMARY KEY,attempts INTEGER NOT NULL,until_at INTEGER NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS rule_versions(id TEXT PRIMARY KEY,definition_json TEXT NOT NULL CHECK(json_valid(definition_json)),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS rounds(id TEXT PRIMARY KEY,seq INTEGER NOT NULL UNIQUE CHECK(seq>0),rule_version TEXT NOT NULL DEFAULT 'eightbirdie-v2-2026-12' REFERENCES rule_versions(id),course TEXT NOT NULL,played_on TEXT NOT NULL,status TEXT NOT NULL CHECK(status IN ('assembling','open','ended','finalized')),revision INTEGER NOT NULL DEFAULT 0,result_version INTEGER,legacy_locked INTEGER NOT NULL DEFAULT 0 CHECK(legacy_locked IN(0,1)),rules_json TEXT NOT NULL CHECK(json_valid(rules_json)),pars_json TEXT NOT NULL CHECK(json_valid(pars_json)),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS round_groups(round_id TEXT NOT NULL REFERENCES rounds(id),group_id TEXT NOT NULL CHECK(group_id IN ('A','B')),score_ready INTEGER NOT NULL DEFAULT 0 CHECK(score_ready IN(0,1)),revision INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(round_id,group_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS participants(round_id TEXT NOT NULL,member_id TEXT NOT NULL REFERENCES members(id),group_id TEXT NOT NULL,seat INTEGER NOT NULL CHECK(seat BETWEEN 1 AND 4),PRIMARY KEY(round_id,member_id),UNIQUE(round_id,group_id,seat),FOREIGN KEY(round_id,group_id) REFERENCES round_groups(round_id,group_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS amounts(round_id TEXT NOT NULL,member_id TEXT NOT NULL,start_amount INTEGER CHECK(start_amount IS NULL OR (typeof(start_amount)='integer' AND start_amount BETWEEN 0 AND 1000000000)),end_amount INTEGER CHECK(end_amount IS NULL OR (typeof(end_amount)='integer' AND end_amount BETWEEN 0 AND 1000000000)),revision INTEGER NOT NULL DEFAULT 0,updated_by TEXT REFERENCES members(id),updated_at TEXT,PRIMARY KEY(round_id,member_id),FOREIGN KEY(round_id,member_id) REFERENCES participants(round_id,member_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS target_snapshots(round_id TEXT NOT NULL,member_id TEXT NOT NULL,target INTEGER NOT NULL CHECK(typeof(target)='integer' AND target>=0),method TEXT NOT NULL,sources_json TEXT NOT NULL CHECK(json_valid(sources_json)),PRIMARY KEY(round_id,member_id),FOREIGN KEY(round_id,member_id) REFERENCES participants(round_id,member_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS ocr_jobs(id TEXT PRIMARY KEY,round_id TEXT NOT NULL,group_id TEXT NOT NULL,part TEXT NOT NULL CHECK(part IN ('full','front','back')),photo_hash TEXT NOT NULL CHECK(length(photo_hash)=64),status TEXT NOT NULL CHECK(status IN ('processing','failed','review','approved')),revision INTEGER NOT NULL DEFAULT 0,attempts INTEGER NOT NULL DEFAULT 1,created_by TEXT NOT NULL REFERENCES members(id),reviewed_by TEXT REFERENCES members(id),error TEXT,created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,expires_at INTEGER NOT NULL,UNIQUE(round_id,photo_hash),FOREIGN KEY(round_id,group_id) REFERENCES round_groups(round_id,group_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS active_card_slots(round_id TEXT NOT NULL,group_id TEXT NOT NULL,part TEXT NOT NULL,job_id TEXT NOT NULL UNIQUE REFERENCES ocr_jobs(id),PRIMARY KEY(round_id,group_id,part),FOREIGN KEY(round_id,group_id) REFERENCES round_groups(round_id,group_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS ocr_candidates(job_id TEXT NOT NULL REFERENCES ocr_jobs(id),row_no INTEGER NOT NULL,member_id TEXT REFERENCES members(id),confidence INTEGER NOT NULL CHECK(confidence BETWEEN 0 AND 100),values_json TEXT NOT NULL CHECK(json_valid(values_json)),printed_total INTEGER,raw_json TEXT NOT NULL CHECK(json_valid(raw_json)),review_note TEXT NOT NULL DEFAULT '',PRIMARY KEY(job_id,row_no));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS scores(round_id TEXT NOT NULL,member_id TEXT NOT NULL,hole INTEGER NOT NULL CHECK(hole BETWEEN 1 AND 18),strokes INTEGER NOT NULL CHECK(typeof(strokes)='integer' AND strokes BETWEEN 1 AND 30),source_job TEXT REFERENCES ocr_jobs(id),revision INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(round_id,member_id,hole),FOREIGN KEY(round_id,member_id) REFERENCES participants(round_id,member_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS settlement_adjustments(round_id TEXT NOT NULL,group_id TEXT NOT NULL,amount INTEGER NOT NULL CHECK(typeof(amount)='integer' AND abs(amount)<=1000000000),reason TEXT NOT NULL CHECK(length(reason)>=4),verified_by TEXT NOT NULL REFERENCES members(id),revision INTEGER NOT NULL DEFAULT 0,PRIMARY KEY(round_id,group_id),FOREIGN KEY(round_id,group_id) REFERENCES round_groups(round_id,group_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS result_versions(round_id TEXT NOT NULL REFERENCES rounds(id),version INTEGER NOT NULL,source_revision INTEGER NOT NULL,tie_decisions_json TEXT NOT NULL CHECK(json_valid(tie_decisions_json)),legacy_json TEXT,created_by TEXT NOT NULL REFERENCES members(id),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(round_id,version));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS result_entries(round_id TEXT NOT NULL,version INTEGER NOT NULL,member_id TEXT NOT NULL REFERENCES members(id),group_id TEXT NOT NULL,rank INTEGER NOT NULL CHECK(rank BETWEEN 1 AND 8),group_rank INTEGER NOT NULL CHECK(group_rank BETWEEN 1 AND 4),total INTEGER NOT NULL CHECK(total BETWEEN 18 AND 540),target INTEGER NOT NULL,metric INTEGER NOT NULL,grade TEXT NOT NULL,net INTEGER,PRIMARY KEY(round_id,version,member_id),UNIQUE(round_id,version,rank),FOREIGN KEY(round_id,version) REFERENCES result_versions(round_id,version));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS promotion_snapshots(round_id TEXT NOT NULL,version INTEGER NOT NULL,member_id TEXT NOT NULL REFERENCES members(id),next_group TEXT NOT NULL CHECK(next_group IN('A','B')),PRIMARY KEY(round_id,version,member_id),FOREIGN KEY(round_id,version) REFERENCES result_versions(round_id,version));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS fund_ledger(id TEXT PRIMARY KEY,amount INTEGER NOT NULL CHECK(typeof(amount)='integer' AND amount<>0 AND abs(amount)<=1000000000),item TEXT NOT NULL, memo TEXT NOT NULL,registered_by TEXT NOT NULL REFERENCES members(id),cancels_id TEXT UNIQUE REFERENCES fund_ledger(id),created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS audit_events(id TEXT PRIMARY KEY,actor TEXT NOT NULL REFERENCES members(id),action TEXT NOT NULL,entity TEXT NOT NULL,before_json TEXT NOT NULL CHECK(json_valid(before_json)),after_json TEXT NOT NULL CHECK(json_valid(after_json)),reason TEXT NOT NULL DEFAULT '',created_at TEXT NOT NULL DEFAULT(strftime('%Y-%m-%dT%H:%M:%fZ','now')));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS request_receipts(actor TEXT NOT NULL REFERENCES members(id),request_id TEXT NOT NULL,body_hash TEXT NOT NULL,response_json TEXT NOT NULL CHECK(json_valid(response_json)),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP,PRIMARY KEY(actor,request_id));
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS legacy_records(source_key TEXT PRIMARY KEY,payload_json TEXT NOT NULL CHECK(json_valid(payload_json)),source_hash TEXT NOT NULL);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS import_runs(source_hash TEXT PRIMARY KEY,source_kind TEXT NOT NULL,counts_json TEXT NOT NULL CHECK(json_valid(counts_json)),created_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP);
--> statement-breakpoint
CREATE TABLE IF NOT EXISTS transaction_assertions(ok INTEGER NOT NULL CHECK(ok=1));
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS participants_insert_guard BEFORE INSERT ON participants WHEN (SELECT status FROM rounds WHERE id=NEW.round_id)<>'assembling' BEGIN SELECT RAISE(ABORT,'group snapshot locked'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS participants_update_guard BEFORE UPDATE ON participants BEGIN SELECT RAISE(ABORT,'group snapshot immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS participants_delete_guard BEFORE DELETE ON participants BEGIN SELECT RAISE(ABORT,'group snapshot immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS targets_update_guard BEFORE UPDATE ON target_snapshots BEGIN SELECT RAISE(ABORT,'target snapshot immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS targets_delete_guard BEFORE DELETE ON target_snapshots BEGIN SELECT RAISE(ABORT,'target snapshot immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS amounts_update_guard BEFORE UPDATE ON amounts WHEN (SELECT status='finalized' OR legacy_locked=1 FROM rounds WHERE id=OLD.round_id) BEGIN SELECT RAISE(ABORT,'finalized amount immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS scores_update_guard BEFORE UPDATE ON scores WHEN (SELECT status='finalized' OR legacy_locked=1 FROM rounds WHERE id=OLD.round_id) BEGIN SELECT RAISE(ABORT,'finalized score immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS scores_insert_guard BEFORE INSERT ON scores WHEN (SELECT status='finalized' OR legacy_locked=1 FROM rounds WHERE id=NEW.round_id) BEGIN SELECT RAISE(ABORT,'finalized score immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS scores_delete_guard BEFORE DELETE ON scores BEGIN SELECT RAISE(ABORT,'scores must be versioned by review'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS round_one_update_guard BEFORE UPDATE ON rounds WHEN OLD.legacy_locked=1 BEGIN SELECT RAISE(ABORT,'round one immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS round_delete_guard BEFORE DELETE ON rounds BEGIN SELECT RAISE(ABORT,'round deletion disabled in V2'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS groups_update_guard BEFORE UPDATE ON round_groups WHEN (SELECT status='finalized' OR legacy_locked=1 FROM rounds WHERE id=OLD.round_id) BEGIN SELECT RAISE(ABORT,'finalized group immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS fund_update_guard BEFORE UPDATE ON fund_ledger BEGIN SELECT RAISE(ABORT,'append-only ledger'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS fund_delete_guard BEFORE DELETE ON fund_ledger BEGIN SELECT RAISE(ABORT,'append-only ledger'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS audit_update_guard BEFORE UPDATE ON audit_events BEGIN SELECT RAISE(ABORT,'append-only audit'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS audit_delete_guard BEFORE DELETE ON audit_events BEGIN SELECT RAISE(ABORT,'append-only audit'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS result_update_guard BEFORE UPDATE ON result_versions BEGIN SELECT RAISE(ABORT,'immutable result version'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS result_delete_guard BEFORE DELETE ON result_versions BEGIN SELECT RAISE(ABORT,'immutable result version'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS entries_update_guard BEFORE UPDATE ON result_entries BEGIN SELECT RAISE(ABORT,'immutable result entries'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS entries_delete_guard BEFORE DELETE ON result_entries BEGIN SELECT RAISE(ABORT,'immutable result entries'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS promotion_update_guard BEFORE UPDATE ON promotion_snapshots BEGIN SELECT RAISE(ABORT,'immutable promotion version'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS promotion_delete_guard BEFORE DELETE ON promotion_snapshots BEGIN SELECT RAISE(ABORT,'immutable promotion version'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS rules_update_guard BEFORE UPDATE ON rule_versions BEGIN SELECT RAISE(ABORT,'rule version immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS rules_delete_guard BEFORE DELETE ON rule_versions BEGIN SELECT RAISE(ABORT,'rule version immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS adjustment_insert_guard BEFORE INSERT ON settlement_adjustments WHEN (SELECT status='finalized' OR legacy_locked=1 FROM rounds WHERE id=NEW.round_id) BEGIN SELECT RAISE(ABORT,'finalized adjustment immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS adjustment_update_guard BEFORE UPDATE ON settlement_adjustments WHEN (SELECT status='finalized' OR legacy_locked=1 FROM rounds WHERE id=OLD.round_id) BEGIN SELECT RAISE(ABORT,'finalized adjustment immutable'); END;
--> statement-breakpoint
CREATE TRIGGER IF NOT EXISTS adjustment_delete_guard BEFORE DELETE ON settlement_adjustments WHEN (SELECT status='finalized' OR legacy_locked=1 FROM rounds WHERE id=OLD.round_id) BEGIN SELECT RAISE(ABORT,'finalized adjustment immutable'); END;
