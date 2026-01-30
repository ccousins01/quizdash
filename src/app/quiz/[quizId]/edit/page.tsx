"use client";

import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import FileUpload, { type ImportedQuestion } from "@/components/quiz/FileUpload";
import VideoEmbed from "@/components/quiz/VideoEmbed";

type QuestionForm = {
  questionText: string;
  questionType: "multiple_choice" | "true_false";
  options: { text: string }[];
  correctIndex: number;
  timeLimit: number;
  points: number;
  videoUrl: string;
};

const OPTION_COLORS = [
  "border-kahoot-red bg-kahoot-red/10",
  "border-kahoot-blue bg-kahoot-blue/10",
  "border-kahoot-yellow bg-kahoot-yellow/10",
  "border-kahoot-green bg-kahoot-green/10",
];

export default function EditQuizPage({
  params,
}: {
  params: Promise<{ quizId: string }>;
}) {
  const { quizId } = use(params);
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [questions, setQuestions] = useState<QuestionForm[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch(`/api/quizzes/${quizId}`)
      .then((r) => r.json())
      .then((data) => {
        setTitle(data.quiz.title);
        setDescription(data.quiz.description || "");
        setQuestions(
          data.questions.map((q: QuestionForm & { videoUrl: string | null }) => ({
            questionText: q.questionText,
            questionType: q.questionType,
            options: q.options,
            correctIndex: q.correctIndex,
            timeLimit: q.timeLimit,
            points: q.points,
            videoUrl: q.videoUrl || "",
          }))
        );
        setLoading(false);
      });
  }, [quizId]);

  const updateQuestion = (index: number, updates: Partial<QuestionForm>) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? { ...q, ...updates } : q))
    );
  };

  const addQuestion = () => {
    setQuestions((prev) => [
      ...prev,
      {
        questionText: "",
        questionType: "multiple_choice",
        options: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }],
        correctIndex: 0,
        timeLimit: 20,
        points: 1000,
        videoUrl: "",
      },
    ]);
  };

  const removeQuestion = (index: number) => {
    if (questions.length <= 1) return;
    setQuestions((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleType = (index: number) => {
    const q = questions[index];
    if (q.questionType === "multiple_choice") {
      updateQuestion(index, {
        questionType: "true_false",
        options: [{ text: "True" }, { text: "False" }],
        correctIndex: 0,
      });
    } else {
      updateQuestion(index, {
        questionType: "multiple_choice",
        options: [{ text: "" }, { text: "" }, { text: "" }, { text: "" }],
        correctIndex: 0,
      });
    }
  };

  const handleImport = (imported: ImportedQuestion[]) => {
    setQuestions((prev) => [...prev, ...imported]);
  };

  const handleSubmit = async () => {
    if (!title.trim()) return alert("Please enter a quiz title");
    setSaving(true);
    try {
      const res = await fetch(`/api/quizzes/${quizId}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, description, questions }),
      });
      if (res.ok) {
        router.push(`/quiz/${quizId}`);
      }
    } catch {
      alert("Failed to save");
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="text-xl text-gray-400">Loading quiz...</div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="mb-8 text-3xl font-bold">Edit Quiz</h1>

      <div className="mb-8 space-y-4 rounded-xl border border-white/10 bg-white/5 p-6">
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-400">
            Quiz Title
          </label>
          <input
            type="text"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-kahoot-purple focus:outline-none"
          />
        </div>
        <div>
          <label className="mb-1 block text-sm font-medium text-gray-400">
            Description
          </label>
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            rows={2}
            className="w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white focus:border-kahoot-purple focus:outline-none"
          />
        </div>
      </div>

      <div className="mb-8">
        <FileUpload onImport={handleImport} />
      </div>

      {questions.map((q, qi) => (
        <div
          key={qi}
          className="mb-6 rounded-xl border border-white/10 bg-white/5 p-6"
        >
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-lg font-bold">Question {qi + 1}</h3>
            <div className="flex gap-2">
              <button
                onClick={() => toggleType(qi)}
                className="rounded-lg bg-white/10 px-3 py-1 text-xs text-gray-300 hover:bg-white/20"
              >
                {q.questionType === "multiple_choice" ? "MC" : "T/F"}
              </button>
              {questions.length > 1 && (
                <button
                  onClick={() => removeQuestion(qi)}
                  className="rounded-lg bg-kahoot-red/20 px-3 py-1 text-xs text-kahoot-red hover:bg-kahoot-red/30"
                >
                  Remove
                </button>
              )}
            </div>
          </div>

          <input
            type="text"
            value={q.questionText}
            onChange={(e) =>
              updateQuestion(qi, { questionText: e.target.value })
            }
            placeholder="Enter your question..."
            className="mb-4 w-full rounded-lg border border-white/10 bg-white/5 px-4 py-3 text-white placeholder-gray-500 focus:border-kahoot-purple focus:outline-none"
          />

          <div className="mb-4 grid grid-cols-1 gap-2 sm:grid-cols-2">
            {q.options.map((opt, oi) => (
              <div
                key={oi}
                className={`flex items-center gap-2 rounded-lg border p-3 ${OPTION_COLORS[oi % OPTION_COLORS.length]}`}
              >
                <input
                  type="radio"
                  name={`correct-${qi}`}
                  checked={q.correctIndex === oi}
                  onChange={() => updateQuestion(qi, { correctIndex: oi })}
                  className="accent-kahoot-green"
                />
                <input
                  type="text"
                  value={opt.text}
                  onChange={(e) => {
                    const newOpts = [...q.options];
                    newOpts[oi] = { text: e.target.value };
                    updateQuestion(qi, { options: newOpts });
                  }}
                  disabled={q.questionType === "true_false"}
                  placeholder={`Option ${oi + 1}`}
                  className="flex-1 bg-transparent text-white placeholder-gray-400 focus:outline-none disabled:opacity-50"
                />
              </div>
            ))}
          </div>

          <div className="mb-4 flex flex-wrap gap-4">
            <div>
              <label className="mb-1 block text-xs text-gray-400">
                Time (sec)
              </label>
              <input
                type="number"
                value={q.timeLimit}
                onChange={(e) =>
                  updateQuestion(qi, {
                    timeLimit: parseInt(e.target.value) || 20,
                  })
                }
                min={5}
                max={120}
                className="w-20 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-kahoot-purple focus:outline-none"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs text-gray-400">
                Points
              </label>
              <input
                type="number"
                value={q.points}
                onChange={(e) =>
                  updateQuestion(qi, {
                    points: parseInt(e.target.value) || 1000,
                  })
                }
                step={100}
                className="w-24 rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white focus:border-kahoot-purple focus:outline-none"
              />
            </div>
            <div className="flex-1">
              <label className="mb-1 block text-xs text-gray-400">
                Video URL
              </label>
              <input
                type="text"
                value={q.videoUrl}
                onChange={(e) =>
                  updateQuestion(qi, { videoUrl: e.target.value })
                }
                placeholder="https://youtube.com/watch?v=..."
                className="w-full rounded-lg border border-white/10 bg-white/5 px-3 py-2 text-sm text-white placeholder-gray-500 focus:border-kahoot-purple focus:outline-none"
              />
            </div>
          </div>

          {q.videoUrl && (
            <div className="mt-2">
              <VideoEmbed url={q.videoUrl} />
            </div>
          )}
        </div>
      ))}

      <div className="flex gap-4">
        <button
          onClick={addQuestion}
          className="rounded-xl border border-white/20 px-6 py-3 font-bold text-white transition hover:bg-white/10"
        >
          + Add Question
        </button>
        <button
          onClick={handleSubmit}
          disabled={saving}
          className="rounded-xl bg-kahoot-purple px-8 py-3 font-bold text-white transition hover:bg-kahoot-purple/80 disabled:opacity-50"
        >
          {saving ? "Saving..." : "Save Changes"}
        </button>
      </div>
    </div>
  );
}
