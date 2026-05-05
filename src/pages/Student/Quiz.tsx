import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { CheckCircle, XCircle, Clock, Award } from 'lucide-react';
import Card from '../../components/UI/Card';
import Button from '../../components/UI/Button';
import * as API from '../../api/APICalls';
import { useAuth } from '../../contexts/AuthContext';
import { toast } from 'react-hot-toast';

interface QuizProps {
  courseId: string;
  contentId: string;
  onComplete?: (score: number) => void;
}

const Quiz: React.FC<QuizProps> = ({ courseId, contentId, onComplete }) => {
  const [questions, setQuestions] = useState<any[]>([]);
  const [answers, setAnswers] = useState<number[]>([]);
  const [currentQuestion, setCurrentQuestion] = useState(0);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [results, setResults] = useState<any>(null);
  const [timeLeft, setTimeLeft] = useState(600); // 10 minutes default
  const { user } = useAuth();

  useEffect(() => {
    const fetchQuiz = async () => {
      try {
        const course = await API.getCourseById(courseId);
        const content = course.content.find((c: any) => c._id === contentId);
        if (content && content.questions) {
          setQuestions(content.questions);
          setAnswers(new Array(content.questions.length).fill(-1));
        }
      } catch (error) {
        toast.error('Failed to load quiz');
      }
    };
    fetchQuiz();
  }, [courseId, contentId]);

  useEffect(() => {
    if (timeLeft > 0 && !isSubmitted) {
      const timer = setTimeout(() => setTimeLeft(timeLeft - 1), 1000);
      return () => clearTimeout(timer);
    } else if (timeLeft === 0 && !isSubmitted) {
      handleSubmit();
    }
  }, [timeLeft, isSubmitted]);

  const handleAnswerSelect = (questionIndex: number, answerIndex: number) => {
    const newAnswers = [...answers];
    newAnswers[questionIndex] = answerIndex;
    setAnswers(newAnswers);
  };

  const handleSubmit = async () => {
    try {
      const result = await API.submitQuiz(courseId, contentId, answers);
      setResults(result);
      setIsSubmitted(true);
      onComplete?.(result.score);
      toast.success(`Quiz completed! Score: ${result.score}%`);
    } catch (error: any) {
      toast.error(error?.response?.data?.error || 'Failed to submit quiz');
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (isSubmitted && results) {
    return (
      <div className="space-y-6">
        <Card className="p-8 text-center">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            className="mb-6"
          >
            {results.score >= 70 ? (
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
            ) : (
              <XCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
            )}
          </motion.div>
          <h2 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
            Quiz Complete!
          </h2>
          <div className="text-6xl font-bold text-blue-600 mb-4">
            {results.score}%
          </div>
          <p className="text-gray-600 dark:text-gray-400 mb-6">
            You got {results.correctAnswers} out of {results.totalQuestions} questions correct
          </p>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-w-2xl mx-auto">
            {results.answers.map((answer: any, index: number) => (
              <div key={index} className={`p-4 rounded-lg ${
                answer.isCorrect ? 'bg-green-50 dark:bg-green-900/50' : 'bg-red-50 dark:bg-red-900/50'
              }`}>
                <div className="font-medium text-sm mb-2">Question {index + 1}</div>
                <div className="text-xs text-gray-600 dark:text-gray-400">
                  <div>Your answer: {answer.yourAnswer}</div>
                  <div>Correct answer: {answer.correctAnswer}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    );
  }

  if (questions.length === 0) {
    return (
      <Card className="p-8 text-center">
        <div className="text-gray-500 dark:text-gray-400">Loading quiz...</div>
      </Card>
    );
  }

  const currentQ = questions[currentQuestion];

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-xl font-semibold text-gray-900 dark:text-white">
            Quiz: Question {currentQuestion + 1} of {questions.length}
          </h2>
          <div className="flex items-center space-x-4">
            <div className="flex items-center text-red-500">
              <Clock className="w-4 h-4 mr-1" />
              <span className="font-mono">{formatTime(timeLeft)}</span>
            </div>
            <div className="flex items-center text-blue-500">
              <Award className="w-4 h-4 mr-1" />
              <span>{Math.round(((currentQuestion + 1) / questions.length) * 100)}% Complete</span>
            </div>
          </div>
        </div>
        
        {/* Progress bar */}
        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
          <div 
            className="bg-blue-500 h-2 rounded-full transition-all duration-300"
            style={{ width: `${((currentQuestion + 1) / questions.length) * 100}%` }}
          />
        </div>
      </Card>

      {/* Question */}
      <Card className="p-8">
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-6">
          {currentQ.question}
        </h3>
        
        <div className="space-y-3">
          {currentQ.options.map((option: string, index: number) => (
            <label
              key={index}
              className={`flex items-center p-4 rounded-lg border-2 cursor-pointer transition-all ${
                answers[currentQuestion] === index
                  ? 'border-blue-500 bg-blue-50 dark:bg-blue-900/50'
                  : 'border-gray-200 dark:border-gray-600 hover:border-gray-300'
              }`}
            >
              <input
                type="radio"
                name={`question-${currentQuestion}`}
                checked={answers[currentQuestion] === index}
                onChange={() => handleAnswerSelect(currentQuestion, index)}
                className="sr-only"
              />
              <div className={`w-4 h-4 rounded-full border-2 mr-3 ${
                answers[currentQuestion] === index
                  ? 'border-blue-500 bg-blue-500'
                  : 'border-gray-300'
              }`}>
                {answers[currentQuestion] === index && (
                  <div className="w-2 h-2 bg-white rounded-full mx-auto mt-0.5" />
                )}
              </div>
              <span className="text-gray-900 dark:text-white">{option}</span>
            </label>
          ))}
        </div>
      </Card>

      {/* Navigation */}
      <div className="flex justify-between">
        <Button
          variant="outline"
          onClick={() => setCurrentQuestion(Math.max(0, currentQuestion - 1))}
          disabled={currentQuestion === 0}
        >
          Previous
        </Button>
        
        <div className="flex space-x-2">
          {questions.map((_, index) => (
            <button
              key={index}
              onClick={() => setCurrentQuestion(index)}
              className={`w-8 h-8 rounded-full text-sm font-medium ${
                index === currentQuestion
                  ? 'bg-blue-500 text-white'
                  : answers[index] !== -1
                  ? 'bg-green-500 text-white'
                  : 'bg-gray-200 dark:bg-gray-700 text-gray-600 dark:text-gray-400'
              }`}
            >
              {index + 1}
            </button>
          ))}
        </div>

        {currentQuestion === questions.length - 1 ? (
          <Button
            onClick={handleSubmit}
            disabled={answers.some(a => a === -1)}
            className="bg-green-600 hover:bg-green-700"
          >
            Submit Quiz
          </Button>
        ) : (
          <Button
            onClick={() => setCurrentQuestion(Math.min(questions.length - 1, currentQuestion + 1))}
          >
            Next
          </Button>
        )}
      </div>
    </div>
  );
};

export default Quiz;


