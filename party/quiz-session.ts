import type * as Party from "partykit/server";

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

type Player = {
  id: string;
  nickname: string;
  totalScore: number;
  correctCount: number;
  totalAnswered: number;
  currentAnswer: number | null;
  answerTime: number | null;
};

type RoomState = {
  quizId: string;
  quizTitle: string;
  questions: Question[];
  players: Record<string, Player>;
  status: "lobby" | "question" | "results" | "leaderboard" | "finished";
  currentQuestionIndex: number;
  questionStartTime: number;
  hostId: string | null;
  roomCode: string;
};

function initialState(): RoomState {
  return {
    quizId: "",
    quizTitle: "",
    questions: [],
    players: {},
    status: "lobby",
    currentQuestionIndex: -1,
    questionStartTime: 0,
    hostId: null,
    roomCode: "",
  };
}

type IncomingMessage =
  | { type: "host_init"; quizId: string; quizTitle: string; questions: Question[]; roomCode: string }
  | { type: "player_join"; nickname: string }
  | { type: "start_game" }
  | { type: "next_question" }
  | { type: "show_leaderboard" }
  | { type: "player_answer"; answerIndex: number }
  | { type: "end_game" };

export default class QuizSession implements Party.Server {
  state: RoomState;

  constructor(readonly room: Party.Room) {
    this.state = initialState();
  }

  onConnect(conn: Party.Connection) {
    // Send current state to new connection
    conn.send(JSON.stringify({
      type: "state_sync",
      state: this.getPublicState(),
      playerId: conn.id,
    }));
  }

  onMessage(message: string, sender: Party.Connection) {
    const msg: IncomingMessage = JSON.parse(message);

    switch (msg.type) {
      case "host_init": {
        this.state.quizId = msg.quizId;
        this.state.quizTitle = msg.quizTitle;
        this.state.questions = msg.questions;
        this.state.roomCode = msg.roomCode;
        this.state.hostId = sender.id;
        this.state.status = "lobby";
        this.broadcastState();
        break;
      }

      case "player_join": {
        this.state.players[sender.id] = {
          id: sender.id,
          nickname: msg.nickname,
          totalScore: 0,
          correctCount: 0,
          totalAnswered: 0,
          currentAnswer: null,
          answerTime: null,
        };
        this.broadcastState();
        break;
      }

      case "start_game":
      case "next_question": {
        if (sender.id !== this.state.hostId) return;

        this.state.currentQuestionIndex =
          msg.type === "start_game" ? 0 : this.state.currentQuestionIndex + 1;

        if (this.state.currentQuestionIndex >= this.state.questions.length) {
          this.state.status = "finished";
          this.broadcastState();
          return;
        }

        // Reset player answers
        for (const player of Object.values(this.state.players)) {
          player.currentAnswer = null;
          player.answerTime = null;
        }

        this.state.status = "question";
        this.state.questionStartTime = Date.now();
        this.broadcastState();

        // Auto-advance when time runs out
        const timeLimit =
          this.state.questions[this.state.currentQuestionIndex].timeLimit;
        setTimeout(() => {
          if (this.state.status === "question") {
            this.state.status = "results";
            this.broadcastState();
          }
        }, timeLimit * 1000);
        break;
      }

      case "player_answer": {
        const player = this.state.players[sender.id];
        if (!player || this.state.status !== "question") return;
        if (player.currentAnswer !== null) return; // already answered

        const question = this.state.questions[this.state.currentQuestionIndex];
        const elapsed = (Date.now() - this.state.questionStartTime) / 1000;

        player.currentAnswer = msg.answerIndex;
        player.answerTime = elapsed;
        player.totalAnswered += 1;

        const isCorrect = msg.answerIndex === question.correctIndex;
        if (isCorrect) {
          const speedBonus = Math.round(
            (1 - elapsed / question.timeLimit) * 500
          );
          player.totalScore += question.points + Math.max(0, speedBonus);
          player.correctCount += 1;
        }

        // Check if all players have answered
        const allAnswered = Object.values(this.state.players).every(
          (p) => p.currentAnswer !== null
        );
        if (allAnswered) {
          this.state.status = "results";
        }

        this.broadcastState();
        break;
      }

      case "show_leaderboard": {
        if (sender.id !== this.state.hostId) return;
        this.state.status = "leaderboard";
        this.broadcastState();
        break;
      }

      case "end_game": {
        if (sender.id !== this.state.hostId) return;
        this.state.status = "finished";
        this.broadcastState();
        break;
      }
    }
  }

  getPublicState() {
    const q = this.state.questions[this.state.currentQuestionIndex];
    // Don't send correctIndex during question phase
    const currentQuestion =
      q && this.state.status === "question"
        ? {
            questionText: q.questionText,
            options: q.options,
            timeLimit: q.timeLimit,
            points: q.points,
            videoUrl: q.videoUrl,
            questionType: q.questionType,
          }
        : q
          ? { ...q }
          : null;

    return {
      quizTitle: this.state.quizTitle,
      roomCode: this.state.roomCode,
      status: this.state.status,
      players: this.state.players,
      currentQuestionIndex: this.state.currentQuestionIndex,
      totalQuestions: this.state.questions.length,
      currentQuestion,
      questionStartTime: this.state.questionStartTime,
      leaderboard: this.getLeaderboard(),
    };
  }

  getLeaderboard() {
    return Object.values(this.state.players)
      .sort((a, b) => b.totalScore - a.totalScore)
      .map((p, i) => ({
        rank: i + 1,
        nickname: p.nickname,
        totalScore: p.totalScore,
        correctCount: p.correctCount,
        totalAnswered: p.totalAnswered,
      }));
  }

  broadcastState() {
    const publicState = this.getPublicState();
    for (const conn of this.room.getConnections()) {
      conn.send(
        JSON.stringify({
          type: "state_sync",
          state: publicState,
          playerId: conn.id,
        })
      );
    }
  }
}

QuizSession satisfies Party.Worker;
