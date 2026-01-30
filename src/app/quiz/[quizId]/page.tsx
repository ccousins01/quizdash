import Link from "next/link";
import { db } from "@/lib/db";
import { quizzes, questions, soloAttempts } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import DeleteQuizButton from "./DeleteQuizButton";

export default async function QuizDetailPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = await params;

  const quiz = await db.query.quizzes.findFirst({
    where: eq(quizzes.id, quizId),
  });

  if (!quiz) notFound();

  const questionList = await db.query.questions.findMany({
    where: eq(questions.quizId, quizId),
    orderBy: questions.sortOrder,
  });

  const attempts = await db.query.soloAttempts.findMany({
    where: eq(soloAttempts.quizId, quizId),
    orderBy: soloAttempts.completedAt,
  });

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-8 flex items-start justify-between">
        <div>
          <h1 className="text-3xl font-bold">{quiz.title}</h1>
          {quiz.description && (
            <p className="mt-2 text-gray-400">{quiz.description}</p>
          )}
          <p className="mt-1 text-sm text-gray-500">
            {questionList.length} questions
          </p>
        </div>
        <div className="flex gap-2">
          <Link
            href={`/quiz/${quizId}/edit`}
            className="rounded-lg bg-white/10 px-4 py-2 text-sm font-semibold text-white hover:bg-white/20"
          >
            Edit
          </Link>
          <DeleteQuizButton quizId={quizId} />
        </div>
      </div>

      {/* Play options */}
      <div className="mb-8 grid gap-4 sm:grid-cols-2">
        <Link
          href={`/quiz/${quizId}/solo`}
          className="rounded-xl bg-kahoot-blue p-6 text-center font-bold text-white transition hover:bg-kahoot-blue/80"
        >
          <div className="mb-2 text-3xl">📖</div>
          <div className="text-xl">Solo Study</div>
          <div className="mt-1 text-sm opacity-80">
            Self-paced with instant feedback
          </div>
        </Link>
        <Link
          href={`/live/host/${quizId}`}
          className="rounded-xl bg-kahoot-green p-6 text-center font-bold text-white transition hover:bg-kahoot-green/80"
        >
          <div className="mb-2 text-3xl">🎮</div>
          <div className="text-xl">Host Live Game</div>
          <div className="mt-1 text-sm opacity-80">
            Multiplayer with room code
          </div>
        </Link>
      </div>

      {/* Questions preview */}
      <h2 className="mb-4 text-xl font-bold">Questions</h2>
      <div className="space-y-3">
        {questionList.map((q, i) => (
          <div
            key={q.id}
            className="rounded-lg border border-white/10 bg-white/5 p-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <span className="mr-2 text-sm text-gray-500">{i + 1}.</span>
                <span className="font-medium">{q.questionText}</span>
              </div>
              <span className="ml-2 rounded bg-white/10 px-2 py-0.5 text-xs text-gray-400">
                {q.questionType === "true_false" ? "T/F" : "MC"} · {q.timeLimit}s · {q.points}pts
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-2">
              {(q.options as { text: string }[]).map((opt, oi) => (
                <span
                  key={oi}
                  className={`rounded px-2 py-1 text-xs ${
                    oi === q.correctIndex
                      ? "bg-kahoot-green/20 text-kahoot-green font-bold"
                      : "bg-white/5 text-gray-400"
                  }`}
                >
                  {opt.text}
                </span>
              ))}
            </div>
            {q.videoUrl && (
              <p className="mt-1 text-xs text-kahoot-blue">🎥 Video attached</p>
            )}
          </div>
        ))}
      </div>

      {/* Solo attempt history */}
      {attempts.length > 0 && (
        <div className="mt-8">
          <h2 className="mb-4 text-xl font-bold">Solo Attempts</h2>
          <div className="space-y-2">
            {attempts.map((a) => (
              <div
                key={a.id}
                className="flex items-center justify-between rounded-lg border border-white/10 bg-white/5 p-3"
              >
                <span className="font-medium">{a.playerName}</span>
                <div className="flex gap-4 text-sm text-gray-400">
                  <span>
                    {a.correctCount}/{a.totalQuestions} correct
                  </span>
                  <span>{a.totalScore} pts</span>
                  <span>
                    {new Date(a.completedAt).toLocaleDateString()}
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
