import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { quizzes, questions } from "@/lib/db/schema";

export async function POST(req: Request) {
  const body = await req.json();
  const { title, description, questions: questionList } = body;

  if (!title || !questionList?.length) {
    return NextResponse.json(
      { error: "Title and at least one question are required" },
      { status: 400 }
    );
  }

  const [quiz] = await db
    .insert(quizzes)
    .values({ title, description: description || null })
    .returning();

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
      quizId: quiz.id,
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

  return NextResponse.json({ quiz }, { status: 201 });
}
