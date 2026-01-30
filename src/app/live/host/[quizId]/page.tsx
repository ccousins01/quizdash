"use client";

import { useState, useEffect, useRef, use } from "react";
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

function generateRoomCode() {
  return Math.random().toString(36).substring(2, 8).toUpperCase();
}

export default function HostPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = use(params);
  const [gameState, setGameState] = useState<GameState | null>(null);
  const [roomCode] = useState(() => generateRoomCode());
  const [initialized, setInitialized] = useState(false);
  const [timeLeft, setTimeLeft] = useState(0);
  const savedRef = useRef(false);

  const ws = usePartySocket({
    host: process.env.NEXT_PUBLIC_PARTYKIT_HOST || "127.0.0.1:1999",
    room: roomCode,
    onMessage(evt) {
      const data = JSON.parse(evt.data);
      if (data.type === "state_sync") {
        setGameState(data.state);
      }
    },
  });

  // Initialize room with quiz data
  useEffect(() => {
    if (initialized) return;
    fetch(`/api/quizzes/${quizId}`)
      .then((r) => r.json())
      .then((data) => {
        ws.send(
          JSON.stringify({
            type: "host_init",
            quizId,
            quizTitle: data.quiz.title,
            questions: data.questions,
            roomCode,
          })
        );
        setInitialized(true);
      });
  }, [quizId, roomCode, ws, initialized]);

  // Timer countdown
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

  // Save results when game finishes
  useEffect(() => {
    if (gameState?.status !== "finished" || savedRef.current) return;
    savedRef.current = true;

    fetch("/api/live", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "create_session",
        quizId,
        roomCode,
        hostName: "Host",
      }),
    })
      .then((r) => r.json())
      .then((sessionData) => {
        fetch("/api/live", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "save_results",
            sessionId: sessionData.session.id,
            players: gameState.leaderboard,
          }),
        });
      });
  }, [gameState?.status, gameState?.leaderboard, quizId, roomCode]);

  const startGame = () => ws.send(JSON.stringify({ type: "start_game" }));
  const nextQuestion = () => ws.send(JSON.stringify({ type: "next_question" }));
  const showLeaderboard = () =>
    ws.send(JSON.stringify({ type: "show_leaderboard" }));
  const endGame = () => ws.send(JSON.stringify({ type: "end_game" }));

  if (!gameState) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-xl text-gray-400">Setting up room...</div>
      </div>
    );
  }

  const playerCount = Object.keys(gameState.players).length;

  // Lobby
  if (gameState.status === "lobby") {
    return (
      <div className="mx-auto max-w-lg text-center">
        <h1 className="mb-2 text-2xl font-bold">{gameState.quizTitle}</h1>
        <p className="mb-8 text-gray-400">
          {gameState.totalQuestions} questions
        </p>

        <div className="mb-8 rounded-2xl border border-white/10 bg-white/5 p-8">
          <p className="mb-2 text-sm text-gray-400">Room Code</p>
          <div className="text-6xl font-black tracking-widest text-kahoot-purple animate-pulse-glow inline-block px-4 py-2 rounded-xl">
            {roomCode}
          </div>
          <p className="mt-4 text-sm text-gray-400">
            Players join at <span className="text-white font-mono">/live/join</span>
          </p>
        </div>

        <div className="mb-8">
          <h3 className="mb-3 text-lg font-bold">
            Players ({playerCount})
          </h3>
          {playerCount === 0 ? (
            <p className="text-gray-500">Waiting for players to join...</p>
          ) : (
            <div className="flex flex-wrap justify-center gap-2">
              {Object.values(gameState.players).map((p) => (
                <span
                  key={p.id}
                  className="rounded-full bg-kahoot-purple/20 px-4 py-2 text-sm font-semibold text-kahoot-purple"
                >
                  {p.nickname}
                </span>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={startGame}
          disabled={playerCount === 0}
          className="rounded-xl bg-kahoot-green px-8 py-4 text-xl font-bold text-white transition hover:bg-kahoot-green/80 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          Start Game
        </button>
      </div>
    );
  }

  // Question phase
  if (gameState.status === "question" && gameState.currentQuestion) {
    const answeredCount = Object.values(gameState.players).filter(
      (p) => p.currentAnswer !== null
    ).length;

    return (
      <div className="mx-auto max-w-2xl">
        <QuestionCard
          questionText={gameState.currentQuestion.questionText}
          options={gameState.currentQuestion.options}
          videoUrl={gameState.currentQuestion.videoUrl}
          disabled
          questionNumber={gameState.currentQuestionIndex + 1}
          totalQuestions={gameState.totalQuestions}
          timeLeft={timeLeft}
          timeLimit={gameState.currentQuestion.timeLimit}
        />
        <div className="mt-6 text-center">
          <div className="text-4xl font-black text-kahoot-purple">{timeLeft}s</div>
          <p className="mt-2 text-gray-400">
            {answeredCount} / {playerCount} answered
          </p>
        </div>
      </div>
    );
  }

  // Results phase
  if (gameState.status === "results" && gameState.currentQuestion) {
    return (
      <div className="mx-auto max-w-2xl">
        <QuestionCard
          questionText={gameState.currentQuestion.questionText}
          options={gameState.currentQuestion.options}
          videoUrl={gameState.currentQuestion.videoUrl}
          correctIndex={gameState.currentQuestion.correctIndex}
          showResult
          disabled
          questionNumber={gameState.currentQuestionIndex + 1}
          totalQuestions={gameState.totalQuestions}
        />
        <div className="mt-6 flex justify-center gap-4">
          <button
            onClick={showLeaderboard}
            className="rounded-xl bg-kahoot-blue px-6 py-3 font-bold text-white transition hover:bg-kahoot-blue/80"
          >
            Show Leaderboard
          </button>
        </div>
      </div>
    );
  }

  // Leaderboard phase
  if (gameState.status === "leaderboard") {
    const isLastQuestion =
      gameState.currentQuestionIndex + 1 >= gameState.totalQuestions;

    return (
      <div className="mx-auto max-w-lg text-center">
        <h2 className="mb-6 text-3xl font-bold">Leaderboard</h2>
        <div className="space-y-2">
          {gameState.leaderboard.map((p, i) => (
            <div
              key={p.nickname}
              className={`flex items-center justify-between rounded-xl p-4 ${
                i === 0
                  ? "bg-kahoot-yellow/20 border border-kahoot-yellow/50"
                  : i === 1
                    ? "bg-white/10"
                    : i === 2
                      ? "bg-white/5"
                      : "bg-white/[0.02]"
              }`}
              style={{ animationDelay: `${i * 100}ms` }}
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
        <div className="mt-6 flex justify-center gap-4">
          {isLastQuestion ? (
            <button
              onClick={endGame}
              className="rounded-xl bg-kahoot-red px-6 py-3 font-bold text-white transition hover:bg-kahoot-red/80"
            >
              End Game
            </button>
          ) : (
            <button
              onClick={nextQuestion}
              className="rounded-xl bg-kahoot-purple px-8 py-3 font-bold text-white transition hover:bg-kahoot-purple/80"
            >
              Next Question
            </button>
          )}
        </div>
      </div>
    );
  }

  // Finished
  if (gameState.status === "finished") {
    return (
      <div className="mx-auto max-w-lg text-center animate-slide-up">
        <h1 className="mb-2 text-4xl font-bold">Game Over!</h1>
        <p className="mb-8 text-gray-400">{gameState.quizTitle}</p>

        <div className="mb-8 space-y-3">
          {gameState.leaderboard.map((p) => (
            <div
              key={p.nickname}
              className={`flex items-center justify-between rounded-xl p-4 ${
                p.rank === 1
                  ? "bg-kahoot-yellow/20 border border-kahoot-yellow/50"
                  : "bg-white/5"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-2xl font-black text-gray-400">
                  {p.rank === 1 ? "🏆" : `#${p.rank}`}
                </span>
                <div className="text-left">
                  <div className="font-bold">{p.nickname}</div>
                  <div className="text-xs text-gray-400">
                    {p.correctCount}/{p.totalAnswered} correct
                  </div>
                </div>
              </div>
              <span className="text-xl font-bold text-kahoot-purple">
                {p.totalScore}
              </span>
            </div>
          ))}
        </div>

        <button
          onClick={() => (window.location.href = `/quiz/${quizId}`)}
          className="rounded-xl border border-white/20 px-6 py-3 font-bold text-white transition hover:bg-white/10"
        >
          Back to Quiz
        </button>
      </div>
    );
  }

  return null;
}
