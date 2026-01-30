"use client";

import { useRouter } from "next/navigation";

export default function DeleteQuizButton({ quizId }: { quizId: string }) {
  const router = useRouter();

  const handleDelete = async () => {
    if (!confirm("Are you sure you want to delete this quiz?")) return;

    const res = await fetch(`/api/quizzes/${quizId}`, { method: "DELETE" });
    if (res.ok) {
      router.push("/");
    }
  };

  return (
    <button
      onClick={handleDelete}
      className="rounded-lg bg-kahoot-red/20 px-4 py-2 text-sm font-semibold text-kahoot-red hover:bg-kahoot-red/30"
    >
      Delete
    </button>
  );
}
