import React, { useState, useEffect } from 'react';
import { QuizSetup } from './components/QuizSetup';
import { QuizRunner } from './components/QuizRunner';
import { QuizResults } from './components/QuizResults';
import { useWidgetProps } from './use-widget-props';
import { useOpenAiGlobal } from './use-openai-global';

export interface QuizItem {
  id: string;
  stem_markdown: string;
  choices: string[];
  correct_index: number;
  explanation_markdown: string;
  tags: string[];
  difficulty: string;
}

export interface QuizData {
  quiz_id: string;
  items: QuizItem[];
}

export interface QuizResult {
  question_id: string;
  selected_index: number;
  correct: boolean;
  timestamp: string;
}

export interface QuizSummary {
  score: number;
  percent: number;
  breakdown: Array<{
    tag: string;
    correct: number;
    total: number;
  }>;
}

type AppState = 'setup' | 'loading' | 'running' | 'results' | 'error';

const App: React.FC = () => {
  const [state, setState] = useState<AppState>('setup');
  const [quizData, setQuizData] = useState<QuizData | null>(null);
  const [results, setResults] = useState<QuizResult[]>([]);
  const [summary, setSummary] = useState<QuizSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Use OpenAI Apps SDK hooks
  const widgetState = useOpenAiGlobal('widgetState');
  const callTool = useOpenAiGlobal('callTool');
  const requestDisplayMode = useOpenAiGlobal('requestDisplayMode');
  const setWidgetState = useOpenAiGlobal('setWidgetState');

  const startQuiz = async (topic: string, difficulty: string, numQuestions: number) => {
    try {
      setState('loading');
      setError(null);

      // Call the display_quiz tool using the SDK hook
      if (!callTool) {
        throw new Error('Tool calling not available');
      }

      const response = await callTool('display_quiz', {
        topic,
        difficulty,
        num_questions: numQuestions
      });

      if (response.result) {
        const data = JSON.parse(response.result);
        setQuizData(data);
        setResults([]);
        setState('running');
        
        // Request fullscreen mode using the SDK hook
        if (requestDisplayMode) {
          await requestDisplayMode({ mode: 'fullscreen' });
        }
      } else {
        throw new Error('Invalid response from quiz generation');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate quiz');
      setState('error');
    }
  };

  const submitAnswer = (questionId: string, selectedIndex: number) => {
    if (!quizData) return;

    // Find the question to check the answer
    const question = quizData.items.find(item => item.id === questionId);
    if (!question) return;

    const isCorrect = selectedIndex === question.correct_index;
    
    const newResult: QuizResult = {
      question_id: questionId,
      selected_index: selectedIndex,
      correct: isCorrect,
      timestamp: new Date().toISOString()
    };
    
    setResults(prev => [...prev, newResult]);
    
    return {
      correct: isCorrect,
      correct_index: question.correct_index,
      explanation_markdown: question.explanation_markdown
    };
  };

  const finishQuiz = async () => {
    if (!quizData) return;

    // Calculate score and summary internally
    const score = results.filter(r => r.correct).length;
    const total = quizData.items.length;
    const percent = Math.round((score / total) * 100);

    // Calculate breakdown by tags
    const breakdown = quizData.items.reduce((acc, item) => {
      item.tags.forEach((tag: string) => {
        if (!acc[tag]) {
          acc[tag] = { correct: 0, total: 0 };
        }
        acc[tag].total++;
        const result = results.find(r => r.question_id === item.id);
        if (result && result.correct) {
          acc[tag].correct++;
        }
      });
      return acc;
    }, {} as Record<string, { correct: number; total: number }>);

    const breakdownArray = Object.entries(breakdown).map(([tag, stats]) => ({
      tag,
      correct: stats.correct,
      total: stats.total,
      percentage: Math.round((stats.correct / stats.total) * 100)
    }));

    const summaryData: QuizSummary = {
      score,
      percent,
      breakdown: breakdownArray
    };

    setSummary(summaryData);
    setState('results');

    // Save state using the SDK hook
    if (setWidgetState) {
      await setWidgetState({
        lastScore: percent,
        weakAreas: breakdownArray
          .filter(item => item.percentage < 70)
          .map(item => item.tag)
      });
    }
  };

  const restartQuiz = () => {
    setQuizData(null);
    setResults([]);
    setSummary(null);
    setError(null);
    setState('setup');
  };

  const retrySameSettings = () => {
    if (quizData) {
      // Extract settings from current quiz and restart
      const topic = 'Calculus II'; // Default topic
      const difficulty = 'medium'; // Default difficulty
      const numQuestions = quizData.items.length;
      startQuiz(topic, difficulty, numQuestions);
    }
  };

  if (state === 'error') {
    return (
      <div className="quiz-container">
        <div className="error">
          <h3>Error</h3>
          <p>{error}</p>
          <button className="btn btn-primary" onClick={restartQuiz}>
            Try Again
          </button>
        </div>
      </div>
    );
  }

  if (state === 'loading') {
    return (
      <div className="quiz-container">
        <div className="loading">Generating your quiz...</div>
      </div>
    );
  }

  if (state === 'running' && quizData) {
    return (
      <QuizRunner
        quizData={quizData}
        results={results}
        onSubmitAnswer={submitAnswer}
        onFinish={finishQuiz}
      />
    );
  }

  if (state === 'results' && summary) {
    return (
      <QuizResults
        summary={summary}
        onRestart={restartQuiz}
        onRetry={retrySameSettings}
      />
    );
  }

  return (
    <QuizSetup
      onStartQuiz={startQuiz}
      lastScore={widgetState?.lastScore}
      weakAreas={widgetState?.weakAreas}
    />
  );
};

export default App;
