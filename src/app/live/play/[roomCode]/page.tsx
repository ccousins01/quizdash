"use client";

import { useState, useEffect, use } from "react";
import usePartySocket from "partysocket/react";
import QuestionCard from "@/components/quiz/QuestionCard";

type GameState = {
  quizTitle: string;
  roomCode: string;
  status: "lobby" | "question" | "results" | "leaderboard" | "finished";
  players: Record<
    string,
    {
      id: string;
      nickname: string;
      totalScore: number;
      correctCount: number;
      totalAnswered: number;
      currentAnswer: number | null;
    }
  >;
  currentQuestionIndex: number;
  totalQuestions: number;
  currentQuestion: {
    questionText: string;
    options: { text: string }[];
    correctIndex?: number;
    timeLimit: number;
    points: number;
    videoUrl: string | null;
    questionType: string;
  } | null;
  questionStartTime: number;
  leaderboard: {
    rank: number;
    nickname: string;
    totalScore: number;
    correctCount: number;
    totalAnswered: number;
  }[];
};

export default function PlayPage({
  params,
}: {
  params: Promise<{ roomCode: string }>;
}) {
  const { roomCode } = use(params);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [playerId, setPlayerId] = useState<string | null>(null);
  const [joined, setJoined] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [timeLeft, setTimeLeft] = useState(0);

  const ws = usePartySocket({
    host: process.env.NEXT_PUBLIC_PARTYKIT_HOST || "127.0.0.1:1999",
    room: roomCode,
    onMessage(evt) {
      const data = JSON.parse(evt.data);
      if (data.type === "state_sync") {
        setGameState(data.state);
        setPlayerId(data.playerId);
      }
    },
  });

  // Auto-join with nickname from session storage
  useEffect(() => {
    if (joined) return;
    const nickname = sessionStorage.getItem("quizdash_nickname") || "Player";
    ws.send(JSON.stringify({ type: "player_join", nickname }));
    setJoined(true);
  }, [ws, joined]);

  // Reset selected answer on new question
  useEffect(() => {
    setSelectedIndex(null);
  }, [gameState?.currentQuestionIndex]);

  // Timer
  useEffect(() => {
    if (gameState?.status !== "question" || !gameState.currentQuestion) return;

    const endTime =
      gameState.questionStartTime +
      gameState.currentQuestion.timeLimit * 1000;

    const interval = setInterval(() => {
      const remaining = Math.max(0, Math.ceil((endTime - Date.now()) / 1000));
      setTimeLeft(remaining);
    }, 100);

    return () => clearInterval(interval);
  }, [gameState?.status, gameState?.questionStartTime, gameState?.currentQuestion]);

  const handleAnswer = (index: number) => {
    if (selectedIndex !== null) return;
    setSelectedIndex(index);
    ws.send(JSON.stringify({ type: "player_answer", answerIndex: index }));
  };

  if (!gameState) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-xl text-gray-400">Connecting...</div>
      </div>
    );
  }

  const myPlayer = playerId ? gameState.players[playerId] : null;
  const myRank = gameState.leaderboard.findIndex(
    (p) => myPlayer && p.nickname === myPlayer.nickname
  );

  // Lobby — waiting for host
  if (gameState.status === "lobby") {
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="mb-2 text-2xl font-bold">{gameState.quizTitle || "Waiting..."}</h1>
        <p className="mb-4 text-gray-400">Room: {roomCode}</p>
        <div className="rounded-xl border border-white/10 bg-white/5 p-8">
          <p className="text-lg text-gray-300">
            You&apos;re in! Waiting for host to start...
          </p>
          {myPlayer && (
            <p className="mt-2 text-kahoot-purple font-bold">
              Playing as: {myPlayer.nickname}
            </p>
          )}
          <p className="mt-4 text-sm text-gray-500">
            {Object.keys(gameState.players).length} players in lobby
          </p>
        </div>
      </div>
    );
  }

  // Question phase — answer
  if (gameState.status === "question" && gameState.currentQuestion) {
    const hasAnswered = selectedIndex !== null;

    if (hasAnswered) {
      return (
        <div className="mx-auto max-w-md text-center">
          <div className="rounded-xl border border-white/10 bg-white/5 p-12">
            <div className="text-4xl mb-4">🙌</div>
            <h2 className="text-2xl font-bold">Answer submitted!</h2>
            <p className="mt-2 text-gray-400">Waiting for everyone else...</p>
            <div className="mt-4 text-3xl font-black text-kahoot-purple">
              {timeLeft}s
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="mx-auto max-w-2xl">
        <QuestionCard
          questionText={gameState.currentQuestion.questionText}
          options={gameState.currentQuestion.options}
          videoUrl={gameState.currentQuestion.videoUrl}
          onSelect={handleAnswer}
          questionNumber={gameState.currentQuestionIndex + 1}
          totalQuestions={gameState.totalQuestions}
          timeLeft={timeLeft}
          timeLimit={gameState.currentQuestion.timeLimit}
        />
      </div>
    );
  }

  // Results phase
  if (gameState.status === "results" && gameState.currentQuestion) {
    const myAnswer = myPlayer?.currentAnswer ?? null;
    const isCorrect = myAnswer === gameState.currentQuestion.correctIndex;

    return (
      <div className="mx-auto max-w-md text-center animate-slide-up">
        <div className="rounded-xl border border-white/10 bg-white/5 p-8">
          <div className="text-5xl mb-4">
            {myAnswer === null ? "⏰" : isCorrect ? "✅" : "❌"}
          </div>
          <h2 className="text-2xl font-bold">
            {myAnswer === null
              ? "Time's up!"
              : isCorrect
                ? "Correct!"
                : "Wrong!"}
          </h2>
          {myPlayer && (
            <p className="mt-4 text-xl font-bold text-kahoot-purple">
              Score: {myPlayer.totalScore}
            </p>
          )}
        </div>
      </div>
    );
  }

  // Leaderboard
  if (gameState.status === "leaderboard") {
    return (
      <div className="mx-auto max-w-lg text-center animate-slide-up">
        <h2 className="mb-6 text-3xl font-bold">Leaderboard</h2>
        <div className="space-y-2">
          {gameState.leaderboard.map((p, i) => (
            <div
              key={p.nickname}
              className={`flex items-center justify-between rounded-xl p-4 ${
                myPlayer && p.nickname === myPlayer.nickname
                  ? "ring-2 ring-kahoot-purple bg-kahoot-purple/10"
                  : i === 0
                    ? "bg-kahoot-yellow/20"
                    : "bg-white/5"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl font-black text-gray-400">
                  #{p.rank}
                </span>
                <span className="text-lg font-bold">{p.nickname}</span>
              </div>
              <span className="text-xl font-bold text-kahoot-purple">
                {p.totalScore}
              </span>
            </div>
          ))}
        </div>
        {myRank >= 0 && (
          <p className="mt-4 text-gray-400">
            You are #{myRank + 1} of {gameState.leaderboard.length}
          </p>
        )}
      </div>
    );
  }

  // Finished
  if (gameState.status === "finished") {
    return (
      <div className="mx-auto max-w-md text-center animate-slide-up">
        <h1 className="mb-2 text-4xl font-bold">Game Over!</h1>
        {myPlayer && (
          <div className="mt-6 rounded-xl border border-white/10 bg-white/5 p-8">
            {myRank === 0 && <div className="text-5xl mb-4">🏆</div>}
            <div className="text-3xl font-black text-kahoot-purple">
              #{myRank + 1}
            </div>
            <div className="mt-2 text-xl font-bold">{myPlayer.nickname}</div>
            <div className="mt-4 flex justify-center gap-6">
              <div>
                <div className="text-2xl font-bold">{myPlayer.totalScore}</div>
                <div className="text-xs text-gray-400">points</div>
              </div>
              <div>
                <div className="text-2xl font-bold text-kahoot-green">
                  {myPlayer.correctCount}
                </div>
                <div className="text-xs text-gray-400">correct</div>
              </div>
            </div>
          </div>
        )}
        <button
          onClick={() => (window.location.href = "/")}
          className="mt-6 rounded-xl border border-white/20 px-6 py-3 font-bold text-white transition hover:bg-white/10"
        >
          Back to Home
        </button>
      </div>
    );
  }

  return null;
}
