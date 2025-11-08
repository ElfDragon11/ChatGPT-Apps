export class QuizStorage {
    quizzes = new Map();
    results = new Map();
    storeQuiz(quizId, quiz) {
        this.quizzes.set(quizId, quiz);
    }
    getQuiz(quizId) {
        return this.quizzes.get(quizId);
    }
    addResult(quizId, result) {
        if (!this.results.has(quizId)) {
            this.results.set(quizId, []);
        }
        this.results.get(quizId).push(result);
    }
    getResults(quizId) {
        return this.results.get(quizId) || [];
    }
    deleteQuiz(quizId) {
        this.quizzes.delete(quizId);
        this.results.delete(quizId);
    }
    // Clean up old quizzes (older than 30 days)
    cleanup() {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        for (const [quizId, quiz] of this.quizzes.entries()) {
            if (new Date(quiz.createdAt) < thirtyDaysAgo) {
                this.deleteQuiz(quizId);
            }
        }
    }
}
