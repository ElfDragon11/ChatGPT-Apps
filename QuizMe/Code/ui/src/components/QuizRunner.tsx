import React, { useState, useEffect } from 'react';
import { QuizData, QuizItem, QuizResult } from '../App';

interface QuizRunnerProps {
  quizData: QuizData;
  results: QuizResult[];
  onSubmitAnswer: (questionId: string, selectedIndex: number) => Promise<any>;
  onFinish: () => void;
}

export const QuizRunner: React.FC<QuizRunnerProps> = ({
  quizData,
  results,
  onSubmitAnswer,
  onFinish
}) => {
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState(0);
  const [selectedAnswer, setSelectedAnswer] = useState<number | null>(null);
  const [showExplanation, setShowExplanation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [questionResult, setQuestionResult] = useState<any>(null);

  const currentQuestion = quizData.items[currentQuestionIndex];
  const progress = ((currentQuestionIndex + 1) / quizData.items.length) * 100;
  const isLastQuestion = currentQuestionIndex === quizData.items.length - 1;

  // Check if this question has already been answered
  const existingResult = results.find(r => r.question_id === currentQuestion.id);

  useEffect(() => {
    if (existingResult) {
      setSelectedAnswer(existingResult.selected_index);
      setShowExplanation(true);
      setQuestionResult({
        correct: existingResult.correct,
        correct_index: currentQuestion.correct_index,
        explanation_markdown: currentQuestion.explanation_markdown
      });
    } else {
      setSelectedAnswer(null);
      setShowExplanation(false);
      setQuestionResult(null);
    }
  }, [currentQuestionIndex, existingResult, currentQuestion]);

  const handleAnswerSelect = (index: number) => {
    if (existingResult || isSubmitting) return;
    setSelectedAnswer(index);
  };

  const handleSubmit = async () => {
    if (selectedAnswer === null || existingResult || isSubmitting) return;

    setIsSubmitting(true);
    try {
      const result = await onSubmitAnswer(currentQuestion.id, selectedAnswer);
      setQuestionResult(result);
      setShowExplanation(true);
      
      // Update widget state with progress
      await window.QuizMe.setState({
        currentQuiz: quizData.quiz_id,
        currentQuestion: currentQuestionIndex + 1,
        totalQuestions: quizData.items.length
      });
    } catch (error) {
      console.error('Error submitting answer:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (isLastQuestion) {
      onFinish();
    } else {
      setCurrentQuestionIndex(prev => prev + 1);
    }
  };

  const renderMath = (text: string) => {
    // Simple LaTeX rendering - in a real app you'd use KaTeX or MathJax
    return text.replace(/\$([^$]+)\$/g, '<span style="font-family: serif; font-style: italic;">$1</span>');
  };

  const getChoiceClass = (index: number) => {
    if (!showExplanation) {
      return selectedAnswer === index ? 'selected' : '';
    }
    
    if (index === currentQuestion.correct_index) {
      return 'correct';
    }
    
    if (index === selectedAnswer && selectedAnswer !== currentQuestion.correct_index) {
      return 'incorrect';
    }
    
    return '';
  };

  return (
    <div className="quiz-container">
      <div className="quiz-header">
        <h2 className="quiz-title">Quiz Progress</h2>
        <p className="quiz-subtitle">
          Question {currentQuestionIndex + 1} of {quizData.items.length}
        </p>
      </div>

      <div className="progress-bar">
        <div 
          className="progress-fill" 
          style={{ width: `${progress}%` }}
        />
      </div>

      <div className="question-container">
        <div 
          className="question-stem"
          dangerouslySetInnerHTML={{ 
            __html: renderMath(currentQuestion.stem_markdown) 
          }}
        />

        <div className="choices-container">
          {currentQuestion.choices.map((choice, index) => (
            <div
              key={index}
              className={`choice-item ${getChoiceClass(index)}`}
              onClick={() => handleAnswerSelect(index)}
              style={{ cursor: existingResult ? 'default' : 'pointer' }}
            >
              <span className="choice-label">
                {String.fromCharCode(65 + index)}.
              </span>
              <span 
                className="choice-text"
                dangerouslySetInnerHTML={{ 
                  __html: renderMath(choice) 
                }}
              />
            </div>
          ))}
        </div>

        {showExplanation && questionResult && (
          <div className="explanation">
            <div className="explanation-title">
              {questionResult.correct ? 'Correct!' : 'Incorrect'}
            </div>
            <div 
              className="explanation-text"
              dangerouslySetInnerHTML={{ 
                __html: renderMath(questionResult.explanation_markdown) 
              }}
            />
          </div>
        )}

        <div className="quiz-controls">
          {!showExplanation ? (
            <button
              className="btn btn-primary"
              onClick={handleSubmit}
              disabled={selectedAnswer === null || isSubmitting}
            >
              {isSubmitting ? 'Submitting...' : 'Submit Answer'}
            </button>
          ) : (
            <button
              className="btn btn-primary"
              onClick={handleNext}
            >
              {isLastQuestion ? 'Finish Quiz' : 'Next Question'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
