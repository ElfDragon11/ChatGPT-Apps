export interface Quiz {
  id: string;
  topic: string;
  subtopics: string[];
  difficulty: string;
  items: any[];
  createdAt: string;
  results: QuizResult[];
}

export interface QuizResult {
  question_id: string;
  selected_index: number;
  correct: boolean;
  timestamp: string;
}

export class QuizStorage {
  private quizzes: Map<string, Quiz> = new Map();
  private results: Map<string, QuizResult[]> = new Map();

  storeQuiz(quizId: string, quiz: Quiz): void {
    this.quizzes.set(quizId, quiz);
  }

  getQuiz(quizId: string): Quiz | undefined {
    return this.quizzes.get(quizId);
  }

  addResult(quizId: string, result: QuizResult): void {
    if (!this.results.has(quizId)) {
      this.results.set(quizId, []);
    }
    this.results.get(quizId)!.push(result);
  }

  getResults(quizId: string): QuizResult[] {
    return this.results.get(quizId) || [];
  }

  deleteQuiz(quizId: string): void {
    this.quizzes.delete(quizId);
    this.results.delete(quizId);
  }

  // Clean up old quizzes (older than 30 days)
  cleanup(): void {
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    for (const [quizId, quiz] of this.quizzes.entries()) {
      if (new Date(quiz.createdAt) < thirtyDaysAgo) {
        this.deleteQuiz(quizId);
      }
    }
  }
}
