import React, { useEffect } from 'react';
import { QuizSummary } from '../App';

interface QuizResultsProps {
  summary: QuizSummary;
  onRestart: () => void;
  onRetry: () => void;
}

export const QuizResults: React.FC<QuizResultsProps> = ({
  summary,
  onRestart,
  onRetry
}) => {
  useEffect(() => {
    // Update widget state with final results
    const updateState = async () => {
      await window.QuizMe.setState({
        lastScore: Math.round(summary.percent),
        weakAreas: summary.breakdown
          .filter(item => item.correct / item.total < 0.5)
          .map(item => item.tag),
        lastQuizCompleted: new Date().toISOString()
      });
    };
    
    updateState();
  }, [summary]);

  const getScoreClass = (percent: number) => {
    if (percent >= 90) return 'score-excellent';
    if (percent >= 80) return 'score-good';
    if (percent >= 70) return 'score-fair';
    return 'score-poor';
  };

  const getScoreMessage = (percent: number) => {
    if (percent >= 90) return 'Excellent work!';
    if (percent >= 80) return 'Great job!';
    if (percent >= 70) return 'Good effort!';
    if (percent >= 60) return 'Keep practicing!';
    return 'Don\'t give up!';
  };

  return (
    <div className="quiz-container">
      <div className="results-container">
        <div className={`score-display ${getScoreClass(summary.percent)}`}>
          {Math.round(summary.percent)}%
        </div>
        
        <h2 style={{ marginBottom: '10px', color: '#2c3e50' }}>
          {getScoreMessage(summary.percent)}
        </h2>
        
        <p style={{ color: '#666', marginBottom: '30px' }}>
          You scored {summary.score} out of {summary.breakdown.reduce((total, item) => total + item.total, 0)} questions
        </p>

        {summary.breakdown.length > 0 && (
          <div className="breakdown">
            <h3 style={{ marginBottom: '20px', color: '#2c3e50' }}>Performance by Topic</h3>
            {summary.breakdown.map((item, index) => {
              const percentage = Math.round((item.correct / item.total) * 100);
              const isWeakArea = percentage < 50;
              
              return (
                <div key={index} className="breakdown-item">
                  <span className="breakdown-tag">
                    {item.tag}
                    {isWeakArea && (
                      <span style={{ 
                        color: '#dc3545', 
                        marginLeft: '8px',
                        fontSize: '0.9rem'
                      }}>
                        (needs practice)
                      </span>
                    )}
                  </span>
                  <span className="breakdown-score">
                    {item.correct}/{item.total} ({percentage}%)
                  </span>
                </div>
              );
            })}
          </div>
        )}

        <div style={{ 
          display: 'flex', 
          gap: '15px', 
          marginTop: '30px',
          flexWrap: 'wrap',
          justifyContent: 'center'
        }}>
          <button 
            className="btn btn-primary" 
            onClick={onRetry}
            style={{ minWidth: '150px' }}
          >
            Retry Same Settings
          </button>
          
          <button 
            className="btn btn-secondary" 
            onClick={onRestart}
            style={{ minWidth: '150px' }}
          >
            New Quiz
          </button>
        </div>

        <div style={{ 
          marginTop: '30px', 
          padding: '20px', 
          background: '#f8f9fa', 
          borderRadius: '8px',
          textAlign: 'left'
        }}>
          <h4 style={{ marginBottom: '15px', color: '#2c3e50' }}>Study Tips</h4>
          <ul style={{ marginLeft: '20px', lineHeight: '1.6' }}>
            {summary.breakdown
              .filter(item => item.correct / item.total < 0.5)
              .map((item, index) => (
                <li key={index} style={{ marginBottom: '8px' }}>
                  Focus on <strong>{item.tag}</strong> - you got {item.correct}/{item.total} correct
                </li>
              ))}
            {summary.breakdown.every(item => item.correct / item.total >= 0.5) && (
              <li>Great job! You're doing well across all topics. Try increasing the difficulty next time!</li>
            )}
          </ul>
        </div>
      </div>
    </div>
  );
};
