"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export default function JoinPage() {
  const router = useRouter();
  const [roomCode, setRoomCode] = useState("");
  const [nickname, setNickname] = useState("");

  const handleJoin = () => {
    const code = roomCode.trim().toUpperCase();
    const name = nickname.trim();
    if (!code) return alert("Enter a room code");
    if (!name) return alert("Enter a nickname");

    // Store nickname in sessionStorage for the play page
    sessionStorage.setItem("quizdash_nickname", name);
    router.push(`/live/play/${code}`);
  };

  return (
    <div className="mx-auto max-w-md text-center">
      <h1 className="mb-2 text-4xl font-bold">
        <span className="text-kahoot-purple">Quiz</span>Dash
      </h1>
      <p className="mb-8 text-gray-400">Enter the room code to join</p>

      <div className="space-y-4">
        <input
          type="text"
          value={roomCode}
          onChange={(e) => setRoomCode(e.target.value.toUpperCase())}
          placeholder="ROOM CODE"
          maxLength={8}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-6 py-4 text-center text-3xl font-black tracking-widest text-white placeholder-gray-600 focus:border-kahoot-purple focus:outline-none"
        />
        <input
          type="text"
          value={nickname}
          onChange={(e) => setNickname(e.target.value)}
          placeholder="Your nickname"
          maxLength={20}
          className="w-full rounded-xl border border-white/10 bg-white/5 px-6 py-4 text-center text-xl text-white placeholder-gray-500 focus:border-kahoot-purple focus:outline-none"
        />
        <button
          onClick={handleJoin}
          className="w-full rounded-xl bg-kahoot-green px-6 py-4 text-xl font-bold text-white transition hover:bg-kahoot-green/80"
        >
          Join!
        </button>
      </div>
    </div>
  );
}
