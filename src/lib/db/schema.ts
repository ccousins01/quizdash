import {
  pgTable,
  uuid,
  text,
  timestamp,
  integer,
  jsonb,
  varchar,
} from "drizzle-orm/pg-core";

export const quizzes = pgTable("quizzes", {
  id: uuid("id").defaultRandom().primaryKey(),
  title: text("title").notNull(),
  description: text("description"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
});

export type QuestionOption = {
  text: string;
};

export const questions = pgTable("questions", {
  id: uuid("id").defaultRandom().primaryKey(),
  quizId: uuid("quiz_id")
    .references(() => quizzes.id, { onDelete: "cascade" })
    .notNull(),
  questionText: text("question_text").notNull(),
  questionType: varchar("question_type", { length: 20 }).notNull().default("multiple_choice"), // multiple_choice | true_false
  options: jsonb("options").$type<QuestionOption[]>().notNull(),
  correctIndex: integer("correct_index").notNull(),
  timeLimit: integer("time_limit").notNull().default(20),
  points: integer("points").notNull().default(1000),
  videoUrl: text("video_url"),
  sortOrder: integer("sort_order").notNull().default(0),
});

export const gameSessions = pgTable("game_sessions", {
  id: uuid("id").defaultRandom().primaryKey(),
  quizId: uuid("quiz_id")
    .references(() => quizzes.id, { onDelete: "cascade" })
    .notNull(),
  roomCode: varchar("room_code", { length: 10 }).notNull(),
  status: varchar("status", { length: 20 }).notNull().default("lobby"), // lobby | active | finished
  hostName: text("host_name"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const playerResults = pgTable("player_results", {
  id: uuid("id").defaultRandom().primaryKey(),
  sessionId: uuid("session_id")
    .references(() => gameSessions.id, { onDelete: "cascade" })
    .notNull(),
  nickname: text("nickname").notNull(),
  totalScore: integer("total_score").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  totalAnswered: integer("total_answered").notNull().default(0),
});

export const soloAttempts = pgTable("solo_attempts", {
  id: uuid("id").defaultRandom().primaryKey(),
  quizId: uuid("quiz_id")
    .references(() => quizzes.id, { onDelete: "cascade" })
    .notNull(),
  playerName: text("player_name").notNull(),
  totalScore: integer("total_score").notNull().default(0),
  correctCount: integer("correct_count").notNull().default(0),
  totalQuestions: integer("total_questions").notNull().default(0),
  completedAt: timestamp("completed_at").defaultNow().notNull(),
});
