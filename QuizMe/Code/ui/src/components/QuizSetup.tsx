import React, { useState } from 'react';

interface QuizSetupProps {
  onStartQuiz: (topic: string, difficulty: string, numQuestions: number) => void;
  lastScore?: number;
  weakAreas?: string[];
}

export const QuizSetup: React.FC<QuizSetupProps> = ({ 
  onStartQuiz, 
  lastScore, 
  weakAreas 
}) => {
  const [topic, setTopic] = useState('');
  const [difficulty, setDifficulty] = useState('medium');
  const [numQuestions, setNumQuestions] = useState(20);

  const handleStart = () => {
    if (!topic.trim()) {
      alert('Please enter a topic for your quiz');
      return;
    }
    onStartQuiz(topic.trim(), difficulty, numQuestions);
  };

  return (
    <div className="quiz-container">
      <div className="quiz-header">
        <h1 className="quiz-title">Quiz Me</h1>
        <p className="quiz-subtitle">Test your knowledge with interactive quizzes</p>
      </div>

      {lastScore !== undefined && (
        <div style={{ 
          background: '#e7f3ff', 
          padding: '15px', 
          borderRadius: '8px', 
          marginBottom: '20px',
          border: '1px solid #b3d9ff'
        }}>
          <strong>Last Score:</strong> {lastScore}%
          {weakAreas && weakAreas.length > 0 && (
            <div style={{ marginTop: '8px' }}>
              <strong>Weak Areas:</strong> {weakAreas.join(', ')}
            </div>
          )}
        </div>
      )}

      <div className="question-container">
        <h3 style={{ marginBottom: '20px', color: '#2c3e50' }}>Quiz Settings</h3>
        
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
            Topic:
          </label>
          <input
            type="text"
            value={topic}
            onChange={(e) => setTopic(e.target.value)}
            placeholder="Enter any topic (e.g., Python Programming, World History, Organic Chemistry)"
            style={{
              width: '100%',
              padding: '10px',
              border: '2px solid #e9ecef',
              borderRadius: '6px',
              fontSize: '1rem'
            }}
          />
        </div>

        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
            Difficulty:
          </label>
          <select 
            value={difficulty} 
            onChange={(e) => setDifficulty(e.target.value)}
            style={{
              width: '100%',
              padding: '10px',
              border: '2px solid #e9ecef',
              borderRadius: '6px',
              fontSize: '1rem'
            }}
          >
            <option value="easy">Easy</option>
            <option value="medium">Medium</option>
            <option value="hard">Hard</option>
            <option value="adaptive">Adaptive</option>
          </select>
        </div>

        <div style={{ marginBottom: '30px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '500' }}>
            Number of Questions:
          </label>
          <input
            type="range"
            min="5"
            max="50"
            value={numQuestions}
            onChange={(e) => setNumQuestions(parseInt(e.target.value))}
            style={{
              width: '100%',
              marginBottom: '10px'
            }}
          />
          <div style={{ textAlign: 'center', color: '#666' }}>
            {numQuestions} questions
          </div>
        </div>

        <button 
          className="btn btn-primary" 
          onClick={handleStart}
          style={{ width: '100%', fontSize: '1.1rem', padding: '15px' }}
        >
          Start Quiz
        </button>
      </div>
    </div>
  );
};
