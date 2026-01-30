import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { db } from "@/lib/db";
import { gameSessions, playerResults } from "@/lib/db/schema";

export async function POST(req: Request) {
  const body = await req.json();
  const { action } = body;

  if (action === "create_session") {
    const { quizId, roomCode, hostName } = body;
    const [session] = await db
      .insert(gameSessions)
      .values({
        quizId,
        roomCode,
        hostName: hostName || "Host",
        status: "lobby",
      })
      .returning();
    return NextResponse.json({ session }, { status: 201 });
  }

  if (action === "save_results") {
    const { sessionId, players } = body;

    await db
      .update(gameSessions)
      .set({ status: "finished" })
      .where(eq(gameSessions.id, sessionId));

    if (players?.length) {
      const values = players.map(
        (p: {
          nickname: string;
          totalScore: number;
          correctCount: number;
          totalAnswered: number;
        }) => ({
          sessionId,
          nickname: p.nickname,
          totalScore: p.totalScore,
          correctCount: p.correctCount,
          totalAnswered: p.totalAnswered,
        })
      );
      await db.insert(playerResults).values(values);
    }

    return NextResponse.json({ success: true });
  }

  return NextResponse.json({ error: "Unknown action" }, { status: 400 });
}
