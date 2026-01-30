"use client";

import VideoEmbed from "./VideoEmbed";

const COLORS = [
  "bg-kahoot-red",
  "bg-kahoot-blue",
  "bg-kahoot-yellow",
  "bg-kahoot-green",
];

const SHAPES = ["triangle", "diamond", "circle", "square"];

type Props = {
  questionText: string;
  options: { text: string }[];
  videoUrl?: string | null;
  selectedIndex?: number | null;
  correctIndex?: number | null;
  showResult?: boolean;
  disabled?: boolean;
  onSelect?: (index: number) => void;
  questionNumber?: number;
  totalQuestions?: number;
  timeLeft?: number;
  timeLimit?: number;
};

export default function QuestionCard({
  questionText,
  options,
  videoUrl,
  selectedIndex,
  correctIndex,
  showResult,
  disabled,
  onSelect,
  questionNumber,
  totalQuestions,
  timeLeft,
  timeLimit,
}: Props) {
  return (
    <div className="animate-slide-up">
      {/* Progress bar */}
      {questionNumber != null && totalQuestions != null && (
        <div className="mb-4 flex items-center gap-3 text-sm text-gray-400">
          <span>
            Question {questionNumber} of {totalQuestions}
          </span>
          <div className="h-2 flex-1 rounded-full bg-white/10">
            <div
              className="h-full rounded-full bg-kahoot-purple transition-all"
              style={{
                width: `${(questionNumber / totalQuestions) * 100}%`,
              }}
            />
          </div>
        </div>
      )}

      {/* Timer bar */}
      {timeLeft != null && timeLimit != null && (
        <div className="mb-4 h-2 rounded-full bg-white/10">
          <div
            className="h-full rounded-full bg-kahoot-red transition-all duration-1000 ease-linear"
            style={{
              width: `${(timeLeft / timeLimit) * 100}%`,
            }}
          />
        </div>
      )}

      {/* Question text */}
      <div className="mb-6 rounded-xl bg-white/10 p-6 text-center">
        <h2 className="text-2xl font-bold">{questionText}</h2>
      </div>

      {/* Video embed */}
      {videoUrl && (
        <div className="mb-6">
          <VideoEmbed url={videoUrl} />
        </div>
      )}

      {/* Answer blocks */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {options.map((option, i) => {
          let extraClasses = "";
          if (showResult && correctIndex != null) {
            if (i === correctIndex) {
              extraClasses = "ring-4 ring-white scale-105";
            } else if (i === selectedIndex && i !== correctIndex) {
              extraClasses = "opacity-50 line-through";
            } else {
              extraClasses = "opacity-30";
            }
          } else if (selectedIndex === i) {
            extraClasses = "ring-4 ring-white scale-105";
          }

          return (
            <button
              key={i}
              onClick={() => onSelect?.(i)}
              disabled={disabled || showResult}
              className={`${COLORS[i % COLORS.length]} flex items-center gap-4 rounded-xl p-5 text-left text-lg font-bold text-white transition hover:scale-[1.02] active:scale-[0.98] disabled:cursor-default disabled:hover:scale-100 ${extraClasses}`}
            >
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-black/20 text-sm">
                {SHAPES[i % SHAPES.length] === "triangle" && "▲"}
                {SHAPES[i % SHAPES.length] === "diamond" && "◆"}
                {SHAPES[i % SHAPES.length] === "circle" && "●"}
                {SHAPES[i % SHAPES.length] === "square" && "■"}
              </span>
              <span>{option.text}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
