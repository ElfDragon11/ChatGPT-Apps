export interface QuizItem {
  id: string;
  stem_markdown: string;
  choices: string[];
  correct_index: number;
  explanation_markdown: string;
  tags: string[];
  difficulty: string;
}

export interface QuizGenerationOptions {
  topic: string;
  subtopics: string[];
  difficulty: 'easy' | 'medium' | 'hard' | 'adaptive';
  numQuestions: number;
  questions?: QuizItem[]; // Optional: pre-generated questions from ChatGPT
}

export class QuizGenerator {
  async generateQuiz(options: QuizGenerationOptions): Promise<QuizItem[]> {
    const { topic, subtopics, difficulty, numQuestions, questions } = options;
    
    // If questions are provided by ChatGPT, use them directly
    if (questions && questions.length > 0) {
      // Validate and process the provided questions
      const processedQuestions = questions.map((question, index) => ({
        id: question.id || `q_${Date.now()}_${index}`,
        stem_markdown: question.stem_markdown,
        choices: question.choices || [],
        correct_index: question.correct_index,
        explanation_markdown: question.explanation_markdown,
        tags: question.tags || [topic.toLowerCase()],
        difficulty: question.difficulty || difficulty
      }));

      // Validate that all questions have the required fields
      for (const question of processedQuestions) {
        if (!question.stem_markdown || !question.choices || question.choices.length !== 4) {
          throw new Error(`Invalid question format: ${question.id}`);
        }
        if (question.correct_index < 0 || question.correct_index > 3) {
          throw new Error(`Invalid correct_index for question: ${question.id}`);
        }
      }

      // Shuffle and limit to requested number
      const shuffled = this.shuffleArray(processedQuestions);
      return shuffled.slice(0, numQuestions);
    }

    // If no questions provided, return an error asking ChatGPT to generate them
    throw new Error(
      `No questions provided for topic "${topic}". ` +
      `Please generate ${numQuestions} multiple-choice questions on "${topic}" ` +
      `with difficulty "${difficulty}". Each question should include: ` +
      `stem_markdown, choices (array of 4 options), correct_index (0-3), ` +
      `explanation_markdown, tags, and difficulty.`
    );
  }

  private shuffleArray<T>(array: T[]): T[] {
    const shuffled = [...array];
    for (let i = shuffled.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
    }
    return shuffled;
  }
}
