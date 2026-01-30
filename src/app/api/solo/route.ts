import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { soloAttempts } from "@/lib/db/schema";

export async function POST(req: Request) {
  const body = await req.json();
  const { quizId, playerName, totalScore, correctCount, totalQuestions } = body;

  const [attempt] = await db
    .insert(soloAttempts)
    .values({
      quizId,
      playerName: playerName || "Anonymous",
      totalScore,
      correctCount,
      totalQuestions,
    })
    .returning();

  return NextResponse.json({ attempt }, { status: 201 });
}
