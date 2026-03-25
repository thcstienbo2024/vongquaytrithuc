/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { ClassManagement } from './pages/ClassManagement';
import { QuestionCreation } from './pages/QuestionCreation';
import { Game } from './pages/Game';
import { Leaderboard } from './pages/Leaderboard';
import { useLocalStorage } from './hooks/useLocalStorage';
import { ClassData, Question, QuestionBank, QuestionLevel, QuestionType } from './types';
import { Toaster } from 'react-hot-toast';

export default function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  
  // Persistence
  const [classes, setClasses] = useLocalStorage<ClassData[]>('lucky-wheel-classes', [
    {
      id: 'sample-class-1',
      name: 'Lớp 1A',
      students: [
        { id: 's1', name: 'Nguyễn Văn A', score: 0 },
        { id: 's2', name: 'Trần Thị B', score: 0 },
        { id: 's3', name: 'Lê Văn C', score: 0 },
        { id: 's4', name: 'Phạm Thị D', score: 0 },
        { id: 's5', name: 'Hoàng Văn E', score: 0 },
      ]
    }
  ]);
  const [questionBanks, setQuestionBanks] = useLocalStorage<QuestionBank[]>('lucky-wheel-question-banks', [
    {
      id: 'sample-bank-1',
      name: 'Câu hỏi đố vui',
      subject: 'Tổng hợp',
      createdAt: new Date().toISOString(),
      questions: [
        {
          id: 'q1',
          content: 'Con gì chân ngắn mà lại có màng, mỏ bẹt màu vàng, hay kêu cạp cạp?',
          answer: 'Con vịt',
          type: QuestionType.MULTIPLE_CHOICE,
          level: QuestionLevel.RECOGNITION,
          timeLimit: 15,
          options: ['Con vịt', 'Con gà', 'Con ngan', 'Con ngỗng']
        },
        {
          id: 'q2',
          content: 'Quả gì không phải để ăn, mà dùng để đá, để lăn, để chuyền?',
          answer: 'Quả bóng',
          type: QuestionType.MULTIPLE_CHOICE,
          level: QuestionLevel.RECOGNITION,
          timeLimit: 15,
          options: ['Quả bóng', 'Quả cam', 'Quả bưởi', 'Quả dừa']
        },
        {
          id: 'q3',
          content: 'Cái gì bằng vải, dùng để che đầu, khi trời nắng gắt, khi trời mưa rơi?',
          answer: 'Cái ô (dù)',
          type: QuestionType.MULTIPLE_CHOICE,
          level: QuestionLevel.RECOGNITION,
          timeLimit: 15,
          options: ['Cái ô (dù)', 'Cái áo', 'Cái mũ', 'Cái khăn']
        }
      ]
    }
  ]);
  const [sessionsCount, setSessionsCount] = useLocalStorage<number>('lucky-wheel-sessions', 0);
  const [selectedBankId, setSelectedBankId] = useState<string>('');
  const [selectedLevels, setSelectedLevels] = useState<QuestionLevel[]>(Object.values(QuestionLevel));

  // Sync selectedBankId with questionBanks
  React.useEffect(() => {
    if (!selectedBankId && questionBanks.length > 0) {
      setSelectedBankId(questionBanks[0].id);
    }
  }, [questionBanks, selectedBankId]);

  const handleUpdateScore = (classId: string, studentId: string, points: number) => {
    const updatedClasses = classes.map(c => {
      if (c.id === classId) {
        return {
          ...c,
          students: c.students.map(s => {
            if (s.id === studentId) {
              return { ...s, score: s.score + points };
            }
            return s;
          })
        };
      }
      return c;
    });
    setClasses(updatedClasses);
    setSessionsCount(prev => prev + 1);
  };

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        const totalQuestions = questionBanks.reduce((acc, bank) => acc + bank.questions.length, 0);
        return (
          <Dashboard 
            stats={{
              classes: classes.length,
              questions: totalQuestions,
              sessions: sessionsCount
            }} 
            onNavigate={setActiveTab}
            questionBanks={questionBanks}
            selectedBankId={selectedBankId}
            onSelectBank={setSelectedBankId}
            selectedLevels={selectedLevels}
            onSelectLevels={setSelectedLevels}
          />
        );
      case 'classes':
        return <ClassManagement classes={classes} setClasses={setClasses} />;
      case 'questions':
        return (
          <QuestionCreation 
            questionBanks={questionBanks} 
            setQuestionBanks={setQuestionBanks} 
            onStartGame={() => setActiveTab('game')} 
            selectedBankId={selectedBankId}
            onSelectBank={setSelectedBankId}
          />
        );
      case 'game':
        return (
          <Game 
            classes={classes} 
            questionBanks={questionBanks} 
            onUpdateScore={handleUpdateScore} 
            onExit={() => setActiveTab('dashboard')}
            initialBankId={selectedBankId}
            initialLevels={selectedLevels}
          />
        );
      case 'leaderboard':
        return <Leaderboard classes={classes} />;
      default:
        return (
          <Dashboard 
            stats={{ classes: 0, questions: 0, sessions: 0 }} 
            onNavigate={setActiveTab}
            questionBanks={questionBanks}
            selectedBankId={selectedBankId}
            onSelectBank={setSelectedBankId}
            selectedLevels={selectedLevels}
            onSelectLevels={setSelectedLevels}
          />
        );
    }
  };

  return (
    <Layout activeTab={activeTab} setActiveTab={setActiveTab}>
      <Toaster position="top-right" />
      {renderContent()}
    </Layout>
  );
}

