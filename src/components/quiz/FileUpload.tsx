"use client";

import { useRef } from "react";
import Papa from "papaparse";

export type ImportedQuestion = {
  questionText: string;
  questionType: "multiple_choice" | "true_false";
  options: { text: string }[];
  correctIndex: number;
  timeLimit: number;
  points: number;
  videoUrl: string;
};

type Props = {
  onImport: (questions: ImportedQuestion[]) => void;
};

export default function FileUpload({ onImport }: Props) {
  const fileRef = useRef<HTMLInputElement>(null);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const ext = file.name.split(".").pop()?.toLowerCase();

    if (ext === "json") {
      const reader = new FileReader();
      reader.onload = (ev) => {
        try {
          const data = JSON.parse(ev.target?.result as string);
          const arr = Array.isArray(data) ? data : data.questions;
          const imported = arr.map(normalizeQuestion);
          onImport(imported);
        } catch {
          alert("Invalid JSON file");
        }
      };
      reader.readAsText(file);
    } else if (ext === "csv") {
      Papa.parse(file, {
        header: true,
        skipEmptyLines: true,
        complete: (results) => {
          const imported = (results.data as Record<string, string>[]).map(
            (row) => normalizeCSVRow(row)
          );
          onImport(imported);
        },
        error: () => alert("Failed to parse CSV"),
      });
    } else {
      alert("Please upload a CSV or JSON file");
    }

    if (fileRef.current) fileRef.current.value = "";
  };

  return (
    <div className="rounded-lg border border-dashed border-white/20 p-6 text-center">
      <p className="mb-2 text-sm text-gray-400">
        Import questions from CSV or JSON
      </p>
      <input
        ref={fileRef}
        type="file"
        accept=".csv,.json"
        onChange={handleFile}
        className="mx-auto block text-sm text-gray-400 file:mr-4 file:rounded-lg file:border-0 file:bg-kahoot-purple/20 file:px-4 file:py-2 file:text-sm file:font-semibold file:text-kahoot-purple hover:file:bg-kahoot-purple/30"
      />
      <p className="mt-2 text-xs text-gray-500">
        CSV columns: question, type, option1, option2, option3, option4,
        correctIndex, timeLimit, points, videoUrl
      </p>
    </div>
  );
}

function normalizeQuestion(q: Record<string, unknown>): ImportedQuestion {
  const questionType =
    q.questionType === "true_false" || q.type === "true_false"
      ? "true_false"
      : "multiple_choice";

  let options: { text: string }[];
  if (Array.isArray(q.options)) {
    options = q.options.map((o: unknown) =>
      typeof o === "string" ? { text: o } : (o as { text: string })
    );
  } else {
    options =
      questionType === "true_false"
        ? [{ text: "True" }, { text: "False" }]
        : [{ text: "" }, { text: "" }, { text: "" }, { text: "" }];
  }

  return {
    questionText: String(q.questionText || q.question || ""),
    questionType,
    options,
    correctIndex: Number(q.correctIndex ?? q.correct ?? 0),
    timeLimit: Number(q.timeLimit ?? 20),
    points: Number(q.points ?? 1000),
    videoUrl: String(q.videoUrl || q.video || ""),
  };
}

function normalizeCSVRow(row: Record<string, string>): ImportedQuestion {
  const questionType =
    row.type === "true_false" ? "true_false" : "multiple_choice";

  const options =
    questionType === "true_false"
      ? [{ text: "True" }, { text: "False" }]
      : [
          { text: row.option1 || "" },
          { text: row.option2 || "" },
          { text: row.option3 || "" },
          { text: row.option4 || "" },
        ];

  return {
    questionText: row.question || "",
    questionType,
    options,
    correctIndex: parseInt(row.correctIndex || "0", 10),
    timeLimit: parseInt(row.timeLimit || "20", 10),
    points: parseInt(row.points || "1000", 10),
    videoUrl: row.videoUrl || "",
  };
}
