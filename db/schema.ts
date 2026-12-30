import {integer,sqliteTable,text} from 'drizzle-orm/sqlite-core';
export const clubState=sqliteTable('club_state',{id:text('id').primaryKey(),data:text('data').notNull(),version:integer('version').notNull().default(0),updatedAt:text('updated_at').notNull()});
export const subscriptions=sqliteTable('push_subscriptions',{endpoint:text('endpoint').primaryKey(),data:text('data').notNull(),member:text('member').notNull(),createdAt:text('created_at').notNull()});
