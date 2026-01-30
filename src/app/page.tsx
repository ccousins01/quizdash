import Link from "next/link";
import { db } from "@/lib/db";
import { quizzes, questions } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export default async function Home() {
  let quizList: { id: string; title: string; description: string | null; createdAt: Date; questionCount: number }[] = [];

  try {
    const rows = await db
      .select({
        id: quizzes.id,
        title: quizzes.title,
        description: quizzes.description,
        createdAt: quizzes.createdAt,
        questionCount: sql<number>`count(${questions.id})::int`,
      })
      .from(quizzes)
      .leftJoin(questions, eq(quizzes.id, questions.quizId))
      .groupBy(quizzes.id)
      .orderBy(quizzes.createdAt);

    quizList = rows;
  } catch {
    // Database not connected yet — show empty state
  }

  return (
    <div>
      <div className="mb-12 text-center">
        <h1 className="mb-4 text-5xl font-bold">
          <span className="text-kahoot-purple">Quiz</span>Dash
        </h1>
        <p className="mx-auto max-w-lg text-lg text-gray-400">
          Free Kahoot-style quiz platform. Create quizzes, study solo, or host
          live multiplayer games.
        </p>
        <div className="mt-6 flex justify-center gap-4">
          <Link
            href="/quiz/create"
            className="rounded-xl bg-kahoot-purple px-6 py-3 text-lg font-bold text-white transition hover:bg-kahoot-purple/80 animate-pulse-glow"
          >
            Create a Quiz
          </Link>
          <Link
            href="/live/join"
            className="rounded-xl border-2 border-kahoot-green bg-kahoot-green/10 px-6 py-3 text-lg font-bold text-kahoot-green transition hover:bg-kahoot-green/20"
          >
            Join Live Game
          </Link>
        </div>
      </div>

      <h2 className="mb-6 text-2xl font-bold">Your Quizzes</h2>

      {quizList.length === 0 ? (
        <div className="rounded-xl border border-white/10 bg-white/5 p-12 text-center">
          <p className="text-lg text-gray-400">No quizzes yet.</p>
          <p className="mt-2 text-gray-500">
            Create your first quiz to get started!
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {quizList.map((quiz) => (
            <Link
              key={quiz.id}
              href={`/quiz/${quiz.id}`}
              className="group rounded-xl border border-white/10 bg-white/5 p-6 transition hover:border-kahoot-purple/50 hover:bg-white/10"
            >
              <h3 className="mb-2 text-xl font-bold group-hover:text-kahoot-purple">
                {quiz.title}
              </h3>
              {quiz.description && (
                <p className="mb-3 text-sm text-gray-400 line-clamp-2">
                  {quiz.description}
                </p>
              )}
              <div className="flex items-center gap-3 text-xs text-gray-500">
                <span>{quiz.questionCount} questions</span>
                <span>
                  {new Date(quiz.createdAt).toLocaleDateString()}
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
