"use client";

import { useState, useEffect, useCallback, use } from "react";
import { useRouter } from "next/navigation";
import QuestionCard from "@/components/quiz/QuestionCard";

type Question = {
  id: string;
  questionText: string;
  questionType: string;
  options: { text: string }[];
  correctIndex: number;
  timeLimit: number;
  points: number;
  videoUrl: string | null;
};

type QuizData = {
  quiz: { id: string; title: string };
  questions: Question[];
};

export default function SoloPlayPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = use(params);
  const router = useRouter();
  const [data, setData] = useState<QuizData | null>(null);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const [showResult, setShowResult] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [timeLeft, setTimeLeft] = useState(0);
  const [startTime, setStartTime] = useState(0);
  const [finished, setFinished] = useState(false);
  const [playerName, setPlayerName] = useState("");
  const [started, setStarted] = useState(false);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    fetch(`/api/quizzes/${quizId}`)
      .then((r) => r.json())
      .then(setData);
  }, [quizId]);

  const currentQuestion = data?.questions[currentIndex];

  // Timer
  useEffect(() => {
    if (!started || !currentQuestion || showResult || finished) return;

    setTimeLeft(currentQuestion.timeLimit);
    setStartTime(Date.now());

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          clearInterval(interval);
          setShowResult(true);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [started, currentIndex, currentQuestion, showResult, finished]);

  const handleSelect = useCallback(
    (index: number) => {
      if (showResult || !currentQuestion) return;
      setSelectedIndex(index);
      setShowResult(true);

      const elapsed = (Date.now() - startTime) / 1000;
      const isCorrect = index === currentQuestion.correctIndex;

      if (isCorrect) {
        const speedBonus = Math.round(
          (1 - elapsed / currentQuestion.timeLimit) * 500
        );
        const score = currentQuestion.points + Math.max(0, speedBonus);
        setTotalScore((prev) => prev + score);
        setCorrectCount((prev) => prev + 1);
      }
    },
    [showResult, currentQuestion, startTime]
  );

  const nextQuestion = () => {
    if (!data) return;
    if (currentIndex + 1 >= data.questions.length) {
      setFinished(true);
    } else {
      setCurrentIndex((prev) => prev + 1);
      setSelectedIndex(null);
      setShowResult(false);
    }
  };

  const saveResults = async () => {
    if (!data || saved) return;
    await fetch("/api/solo", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        quizId,
        playerName: playerName || "Anonymous",
        totalScore,
        correctCount,
        totalQuestions: data.questions.length,
      }),
    });
    setSaved(true);
  };

  if (!data) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-xl text-gray-400">Loading quiz...</div>
      </div>
    );
  }

  // Name entry
  if (!started) {
    return (
      <div className="mx-auto max-w-md text-center">
        <h1 className="mb-2 text-3xl font-bold">{data.quiz.title}</h1>
        <p className="mb-6 text-gray-400">
          {data.questions.length} questions · Solo Study
        </p>
        <div className="mb-6">
          <input
            type="text"
            value={playerName}
            onChange={(e) => setPlayerName(e.target.value)}
            placeholder="Your name (optional)"
            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-center text-white placeholder-gray-500 focus:border-kahoot-purple focus:outline-none"
          />
        </div>
        <button
          onClick={() => setStarted(true)}
          className="rounded-xl bg-kahoot-purple px-8 py-4 text-xl font-bold text-white transition hover:bg-kahoot-purple/80 animate-pulse-glow"
        >
          Start Quiz
        </button>
      </div>
    );
  }

  // Finished
  if (finished) {
    const percentage = Math.round(
      (correctCount / data.questions.length) * 100
    );

    return (
      <div className="mx-auto max-w-md text-center animate-slide-up">
        <h1 className="mb-6 text-4xl font-bold">Quiz Complete!</h1>
        <div className="mb-8 rounded-xl border border-white/10 bg-white/5 p-8">
          <div className="mb-4 text-6xl font-bold text-kahoot-purple">
            {totalScore}
          </div>
          <div className="text-lg text-gray-400">points</div>
          <div className="mt-4 flex justify-center gap-8">
            <div>
              <div className="text-2xl font-bold text-kahoot-green">
                {correctCount}
              </div>
              <div className="text-sm text-gray-400">correct</div>
            </div>
            <div>
              <div className="text-2xl font-bold text-kahoot-red">
                {data.questions.length - correctCount}
              </div>
              <div className="text-sm text-gray-400">wrong</div>
            </div>
            <div>
              <div className="text-2xl font-bold">{percentage}%</div>
              <div className="text-sm text-gray-400">accuracy</div>
            </div>
          </div>
        </div>
        <div className="flex flex-col gap-3">
          {!saved ? (
            <button
              onClick={saveResults}
              className="rounded-xl bg-kahoot-green px-6 py-3 font-bold text-white transition hover:bg-kahoot-green/80"
            >
              Save Results
            </button>
          ) : (
            <div className="text-sm text-kahoot-green">Results saved!</div>
          )}
          <button
            onClick={() => router.push(`/quiz/${quizId}`)}
            className="rounded-xl border border-white/20 px-6 py-3 font-bold text-white transition hover:bg-white/10"
          >
            Back to Quiz
          </button>
        </div>
      </div>
    );
  }

  // Playing
  return (
    <div className="mx-auto max-w-2xl">
      <div className="mb-4 flex items-center justify-between text-sm text-gray-400">
        <span>{data.quiz.title}</span>
        <span className="text-xl font-bold text-white">{totalScore} pts</span>
      </div>

      <QuestionCard
        questionText={currentQuestion!.questionText}
        options={currentQuestion!.options}
        videoUrl={currentQuestion!.videoUrl}
        selectedIndex={selectedIndex}
        correctIndex={currentQuestion!.correctIndex}
        showResult={showResult}
        disabled={showResult}
        onSelect={handleSelect}
        questionNumber={currentIndex + 1}
        totalQuestions={data.questions.length}
        timeLeft={timeLeft}
        timeLimit={currentQuestion!.timeLimit}
      />

      {showResult && (
        <div className="mt-6 text-center animate-slide-up">
          <p className="mb-4 text-lg font-bold">
            {selectedIndex === currentQuestion!.correctIndex ? (
              <span className="text-kahoot-green">Correct!</span>
            ) : selectedIndex === null ? (
              <span className="text-kahoot-yellow">Time&apos;s up!</span>
            ) : (
              <span className="text-kahoot-red">Wrong!</span>
            )}
          </p>
          <button
            onClick={nextQuestion}
            className="rounded-xl bg-kahoot-purple px-8 py-3 font-bold text-white transition hover:bg-kahoot-purple/80"
          >
            {currentIndex + 1 >= data.questions.length
              ? "See Results"
              : "Next Question"}
          </button>
        </div>
      )}
    </div>
  );
}
