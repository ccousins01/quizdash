import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quizzes, questions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params;

  const quiz = await db.query.quizzes.findFirst({
    where: eq(quizzes.id, quizId),
  });

  if (!quiz) {
    return NextResponse.json({ error: "Quiz not found" }, { status: 404 });
  }

  const questionList = await db.query.questions.findMany({
    where: eq(questions.quizId, quizId),
    orderBy: questions.sortOrder,
  });

  return NextResponse.json({ quiz, questions: questionList });
}

export async function PUT(
  req: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params;
  const body = await req.json();
  const { title, description, questions: questionList } = body;

  await db
    .update(quizzes)
    .set({ title, description, updatedAt: new Date() })
    .where(eq(quizzes.id, quizId));

  // Delete old questions and insert new ones
  await db.delete(questions).where(eq(questions.quizId, quizId));

  if (questionList?.length) {
    const questionValues = questionList.map(
      (q: {
        questionText: string;
        questionType: string;
        options: { text: string }[];
        correctIndex: number;
        timeLimit: number;
        points: number;
        videoUrl: string;
      }, i: number) => ({
        quizId,
        questionText: q.questionText,
        questionType: q.questionType || "multiple_choice",
        options: q.options,
        correctIndex: q.correctIndex,
        timeLimit: q.timeLimit || 20,
        points: q.points || 1000,
        videoUrl: q.videoUrl || null,
        sortOrder: i,
      })
    );
    await db.insert(questions).values(questionValues);
  }

  return NextResponse.json({ success: true });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ quizId: string }> }
) {
  const { quizId } = await params;
  await db.delete(quizzes).where(eq(quizzes.id, quizId));
  return NextResponse.json({ success: true });
}
