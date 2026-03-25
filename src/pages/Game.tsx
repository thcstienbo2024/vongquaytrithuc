import React, { useState, useEffect } from 'react';
import { Wheel } from '../components/Wheel';
import { Timer } from '../components/Timer';
import { ClassData, Question, QuestionLevel, QuestionBank, Student } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import { Trophy, Users, BookOpen, Eye, Star, RotateCcw, Check, X, FileText, ArrowDown, ChevronDown, Sparkles } from 'lucide-react';
import confetti from 'canvas-confetti';
import toast from 'react-hot-toast';
import { playSound } from '../services/audio';
import { MarkdownRenderer } from '../components/MarkdownRenderer';

interface GameProps {
  classes: ClassData[];
  questionBanks: QuestionBank[];
  onUpdateScore: (classId: string, studentId: string, points: number) => void;
  onExit: () => void;
  initialBankId?: string;
  initialLevels?: QuestionLevel[];
}

export const Game: React.FC<GameProps> = ({ classes, questionBanks, onUpdateScore, onExit, initialBankId, initialLevels }) => {
  const [selectedClassId, setSelectedClassId] = useState<string>(classes[0]?.id || '');
  const [selectedBankId, setSelectedBankId] = useState<string>(initialBankId || questionBanks[0]?.id || '');
  const [isSpinning, setIsSpinning] = useState(false);
  const [gameState, setGameState] = useState<'setup' | 'spinning' | 'question' | 'result'>('setup');

  const [expandedGrades, setExpandedGrades] = useState<string[]>([]);
  const [expandedSubjects, setExpandedSubjects] = useState<string[]>([]);

  // Auto-expand hierarchy when a bank is selected
  useEffect(() => {
    if (selectedBankId) {
      const bank = questionBanks.find(b => b.id === selectedBankId);
      if (bank) {
        const bankGrade = bank.grade || 'Chưa phân loại';
        const bankSubject = bank.subject || 'Chưa phân loại';
        setExpandedGrades(prev => prev.includes(bankGrade) ? prev : [...prev, bankGrade]);
        setExpandedSubjects(prev => prev.includes(`${bankGrade}-${bankSubject}`) ? prev : [...prev, `${bankGrade}-${bankSubject}`]);
      }
    }
  }, [selectedBankId, questionBanks]);

  const grades = Array.from(new Set(questionBanks.map(b => b.grade || 'Chưa phân loại')));

  const toggleGrade = (grade: string) => {
    setExpandedGrades(prev => 
      prev.includes(grade) ? prev.filter(g => g !== grade) : [...prev, grade]
    );
  };

  const toggleSubject = (grade: string, subj: string) => {
    const key = `${grade}-${subj}`;
    setExpandedSubjects(prev => 
      prev.includes(key) ? prev.filter(k => k !== key) : [...prev, key]
    );
  };

  // Auto-select class if only one exists or if none selected
  useEffect(() => {
    if (!selectedClassId && classes.length > 0) {
      setSelectedClassId(classes[0].id);
    }
  }, [classes, selectedClassId]);

  const [currentStudent, setCurrentStudent] = useState<Student | null>(null);
  const [currentQuestion, setCurrentQuestion] = useState<Question | null>(null);
  const [showAnswer, setShowAnswer] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  
  const [usedStudentIds, setUsedStudentIds] = useState<string[]>([]);
  const [usedQuestionIds, setUsedQuestionIds] = useState<string[]>([]);
  const [noRepetition, setNoRepetition] = useState(true);
  const [gameLevels, setGameLevels] = useState<QuestionLevel[]>(initialLevels || Object.values(QuestionLevel));
  const [showLevelSelector, setShowLevelSelector] = useState(false);

  const toggleLevel = (level: QuestionLevel) => {
    if (gameLevels.includes(level)) {
      if (gameLevels.length > 1) {
        setGameLevels(gameLevels.filter(l => l !== level));
      } else {
        toast.error('Phải chọn ít nhất một mức độ!');
      }
    } else {
      setGameLevels([...gameLevels, level]);
    }
  };
  const [hasAwardedPoints, setHasAwardedPoints] = useState(false);

  const selectedClass = classes.find(c => c.id === selectedClassId);
  const selectedBank = questionBanks.find(b => b.id === selectedBankId);
  const questions = selectedBank?.questions || [];
  
  const availableStudents = selectedClass?.students.filter(s => !noRepetition || !usedStudentIds.includes(s.id)) || [];
  
  const filteredQuestions = questions.filter(q => 
    !usedQuestionIds.includes(q.id) && 
    gameLevels.includes(q.level)
  );

  const calledStudents = selectedClass?.students.filter(s => usedStudentIds.includes(s.id)) || [];

  const handleSpinFinished = (studentName: string) => {
    const student = selectedClass?.students.find(s => s.name === studentName);
    if (!student) return;

    if (filteredQuestions.length === 0) {
      toast.error('Không còn câu hỏi thuộc mức độ đã chọn!');
      setGameState('setup');
      return;
    }

    const randomIndex = Math.floor(Math.random() * filteredQuestions.length);
    const question = filteredQuestions[randomIndex];

    setCurrentStudent(student);
    setCurrentQuestion(question);
    setUsedStudentIds([...usedStudentIds, student.id]);
    setUsedQuestionIds([...usedQuestionIds, question.id]);
    setShowAnswer(false);
    setSelectedOption(null);
    
    setGameState('result');
    
    // Confetti for the winner
    confetti({
      particleCount: 150,
      spread: 100,
      origin: { y: 0.6 },
      colors: ['#6366f1', '#ec4899', '#f59e0b', '#10b981']
    });

    // Auto transition to question after 2 seconds of showing the winner
    setTimeout(() => {
      setGameState('question');
    }, 2500);
  };

  const handleScore = (points: number) => {
    if (currentStudent && selectedClassId && !hasAwardedPoints) {
      onUpdateScore(selectedClassId, currentStudent.id, points);
      setHasAwardedPoints(true);
      if (points > 0) {
        playSound('win');
        confetti({
          particleCount: 100,
          spread: 70,
          origin: { y: 0.6 },
          colors: ['#6366f1', '#ec4899', '#f59e0b']
        });
        toast.success(`+${points} điểm cho ${currentStudent.name}!`);
      }
    }
  };

  const handleContinue = () => {
    setGameState('setup');
    setCurrentStudent(null);
    setCurrentQuestion(null);
    setHasAwardedPoints(false);
  };

  const resetGame = () => {
    if (confirm('Bạn có muốn bắt đầu lại phiên chơi mới? (Xóa lịch sử đã quay)')) {
      setUsedStudentIds([]);
      setUsedQuestionIds([]);
      setGameState('setup');
    }
  };

  if (classes.length === 0 || questionBanks.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh] text-center space-y-6">
        <div className="w-20 h-20 bg-slate-100 rounded-full flex items-center justify-center text-slate-400">
          <RotateCcw size={40} />
        </div>
        <div>
          <h3 className="text-2xl font-bold text-slate-800">Chưa sẵn sàng</h3>
          <p className="text-slate-500 mt-2 max-w-md">
            Bạn cần có ít nhất 1 lớp học và 1 ngân hàng câu hỏi để bắt đầu trò chơi.
          </p>
        </div>
        <div className="flex gap-4">
          <button className="px-6 py-2 bg-white border border-slate-200 rounded-xl font-medium text-slate-600">Hướng dẫn</button>
        </div>
      </div>
    );
  }

  return (
    <div className="h-[calc(100vh-40px)] flex flex-col overflow-hidden bg-gradient-to-br from-white via-slate-50/20 to-indigo-50/10 flex-1 rounded-[2.5rem] p-6 border border-white shadow-2xl shadow-indigo-100/20">
      <AnimatePresence mode="wait">
        {gameState === 'setup' && (
          <motion.div
            key="setup"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            className="flex-1 flex flex-col h-full"
          >
            {/* Header Title */}
            <div className="flex justify-between items-center mb-4">
              <div className="hidden lg:block w-32" />
              <div className="text-center flex-1">
                <motion.h2 
                  initial={{ scale: 0.9 }}
                  animate={{ scale: 1 }}
                  className="text-4xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 drop-shadow-sm py-1"
                >
                  VÒNG QUAY TRI THỨC
                </motion.h2>
                <motion.div 
                  initial={{ width: 0 }}
                  animate={{ width: '8rem' }}
                  className="h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500 mx-auto rounded-full mt-1" 
                />
              </div>
              <button 
                onClick={onExit}
                className="flex items-center gap-2 px-4 py-2 bg-white text-slate-600 rounded-xl border border-slate-200 hover:bg-slate-50 transition-all text-[10px] font-black shadow-sm"
              >
                <X size={14} /> Thoát
              </button>
            </div>

            <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 gap-4 items-start overflow-hidden">
              {/* Left Column: Class & Called List */}
              <div className="lg:col-span-2 space-y-3 h-full flex flex-col overflow-hidden">
                <div className="bg-gradient-to-br from-indigo-50/80 to-purple-50/60 px-3 py-2.5 rounded-2xl shadow-sm border border-indigo-100/50 flex items-center gap-2.5 group hover:border-indigo-300 transition-all">
                  <div className="w-10 h-10 rounded-full bg-white border border-indigo-200 overflow-hidden shrink-0 flex items-center justify-center shadow-sm group-hover:scale-105 transition-transform">
                    <img 
                      src={`https://api.dicebear.com/7.x/bottts/svg?seed=${encodeURIComponent(selectedClassId)}&backgroundColor=b6e3f4`} 
                      alt="Class Avatar"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="flex flex-col flex-1 min-w-0">
                    <span className="text-[8px] font-black text-indigo-500 uppercase tracking-widest">Lớp học</span>
                    <select
                      value={selectedClassId}
                      onChange={(e) => setSelectedClassId(e.target.value)}
                      className="bg-transparent font-black text-slate-700 outline-none text-xs cursor-pointer w-full truncate hover:text-indigo-600 transition-colors"
                    >
                      {classes.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="bg-white p-4 rounded-3xl border border-indigo-100/50 shadow-xl shadow-indigo-100/10 flex-1 flex flex-col min-h-0 overflow-hidden">
                  <h3 className="text-xs font-black text-slate-800 flex items-center justify-between mb-4 shrink-0 px-1">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full flex items-center justify-center overflow-hidden border border-indigo-100 shadow-sm">
                        <Users size={14} className="text-indigo-600" />
                      </div>
                      <div className="flex flex-col">
                        <span className="text-[9px] font-black uppercase tracking-widest text-indigo-400">Học sinh</span>
                        <span className="text-slate-700">Đã gọi</span>
                      </div>
                    </div>
                    <span className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white text-[9px] font-black px-2 py-0.5 rounded-full shadow-lg shadow-indigo-200">
                      {calledStudents.length}
                    </span>
                  </h3>
                  <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-2">
                    {calledStudents.length === 0 ? (
                      <div className="flex-1 flex flex-col items-center justify-center py-8 opacity-40">
                        <div className="w-16 h-16 rounded-full bg-indigo-50/30 flex items-center justify-center mb-3 border border-dashed border-indigo-200">
                          <BookOpen size={24} className="text-indigo-300" />
                        </div>
                        <p className="text-[9px] font-black text-indigo-300 uppercase tracking-[0.2em]">Chưa có ai</p>
                      </div>
                    ) : (
                      calledStudents.map((s, idx) => (
                        <motion.div 
                          key={s.id} 
                          initial={{ opacity: 0, x: 20, scale: 0.9 }}
                          animate={{ opacity: 1, x: 0, scale: 1 }}
                          transition={{ delay: idx * 0.05 }}
                          className="flex justify-between items-center p-3 bg-gradient-to-r from-indigo-50/30 to-purple-50/20 rounded-xl border border-indigo-100/50 shadow-sm group hover:border-indigo-400 hover:bg-white transition-all duration-300"
                        >
                          <div className="flex flex-col min-w-0">
                            <span className="font-black text-slate-700 text-xs truncate pr-2">{s.name}</span>
                            <span className="text-[8px] font-black text-indigo-400 uppercase tracking-widest">Đã trả lời</span>
                          </div>
                          <span className="bg-indigo-600/10 text-indigo-600 px-2 py-0.5 rounded-full text-[9px] font-black border border-indigo-100">
                            {s.score}đ
                          </span>
                        </motion.div>
                      ))
                    )}
                  </div>
                </div>
              </div>

              {/* Center Column: Wheel */}
              <div className="lg:col-span-8 flex flex-col items-center justify-center h-full relative">
                {/* Decorative Elements */}
                {/* Gentle Decorative Elements */}
                <motion.div 
                  animate={{ y: [0, -15, 0], x: [0, 10, 0], rotate: [0, 5, 0] }}
                  transition={{ duration: 8, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute top-10 left-10 w-24 h-24 opacity-30 hidden xl:block blur-[1px]"
                >
                  <img src="https://cdn-icons-png.flaticon.com/512/414/414927.png" alt="Soft Cloud" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                </motion.div>
                <motion.div 
                  animate={{ scale: [1, 1.2, 1], opacity: [0.2, 0.5, 0.2], rotate: [0, 15, 0] }}
                  transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute top-20 right-10 w-20 h-20 hidden xl:block"
                >
                  <img src="https://cdn-icons-png.flaticon.com/512/1828/1828884.png" alt="Soft Star" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                </motion.div>
                
                {/* Small Pretty Flower Bouquet */}
                <motion.div 
                  animate={{ y: [0, -10, 0], rotate: [-5, 5, -5] }}
                  transition={{ duration: 5, repeat: Infinity, ease: "easeInOut" }}
                  className="absolute bottom-10 left-10 w-24 h-24 opacity-60 hidden xl:block drop-shadow-md"
                >
                  <img src="https://cdn-icons-png.flaticon.com/512/2913/2913520.png" alt="Flower Bouquet" className="w-full h-full object-contain" referrerPolicy="no-referrer" />
                </motion.div>

                {/* Soft Floating Glows for Atmosphere */}
                {[...Array(8)].map((_, i) => (
                  <motion.div
                    key={`glow-${i}`}
                    initial={{ 
                      x: Math.random() * 800 - 400, 
                      y: Math.random() * 800 - 400,
                      opacity: 0,
                      scale: Math.random() * 0.5 + 0.5
                    }}
                    animate={{ 
                      y: [0, -60, 0],
                      x: [0, Math.random() * 30 - 15, 0],
                      opacity: [0, 0.2, 0] 
                    }}
                    transition={{ 
                      duration: 6 + Math.random() * 6, 
                      repeat: Infinity, 
                      delay: Math.random() * 8 
                    }}
                    className="absolute w-4 h-4 bg-gradient-to-br from-indigo-200 to-purple-200 rounded-full blur-md pointer-events-none"
                  />
                ))}

                {/* Sparkles */}
                <motion.div 
                  animate={{ opacity: [0, 0.8, 0], scale: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 0 }}
                  className="absolute top-[20%] left-[30%] w-6 h-6 text-amber-400/60"
                >
                  <Sparkles size={24} fill="currentColor" />
                </motion.div>
                <motion.div 
                  animate={{ opacity: [0, 0.8, 0], scale: [0.5, 1, 0.5] }}
                  transition={{ duration: 2, repeat: Infinity, delay: 1 }}
                  className="absolute bottom-[20%] right-[30%] w-6 h-6 text-amber-400/60"
                >
                  <Sparkles size={24} fill="currentColor" />
                </motion.div>

                <div className="relative scale-75 md:scale-95">
                  <div className="absolute -inset-32 bg-white/60 blur-[140px] rounded-full animate-pulse" />
                  <div className="absolute -inset-24 bg-indigo-50/20 blur-[120px] rounded-full" />
                  <div className="absolute -inset-12 bg-white/40 blur-[60px] rounded-full" />
                  <Wheel 
                    items={availableStudents.map(s => s.name)} 
                    onFinished={handleSpinFinished}
                    isSpinning={isSpinning}
                    setIsSpinning={setIsSpinning}
                  />
                </div>
              </div>

              {/* Right Column: Options & Restart */}
              <div className="lg:col-span-2 space-y-3 h-full flex flex-col overflow-hidden">
                <div className="bg-white p-4 rounded-3xl border border-indigo-100/50 shadow-xl shadow-indigo-100/10 flex-1 flex flex-col min-h-0 overflow-hidden">
                  <div className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-3">
                    {/* Question Bank Selector */}
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-indigo-500 uppercase tracking-widest px-1">Ngân hàng câu hỏi</label>
                      <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                        {grades.map(gradeName => {
                          const isGradeExpanded = expandedGrades.includes(gradeName);
                          const banksInGrade = questionBanks.filter(b => (b.grade || 'Chưa phân loại') === gradeName);
                          const subjectsInGrade = Array.from(new Set(banksInGrade.map(b => b.subject || 'Chưa phân loại')));

                          return (
                            <div key={gradeName} className="space-y-1">
                              <button 
                                onClick={() => toggleGrade(gradeName)}
                                className={`w-full flex items-center justify-between p-2 rounded-xl transition-all ${
                                  isGradeExpanded ? 'bg-indigo-50/50 text-indigo-600' : 'bg-white border border-slate-100 text-slate-500 hover:border-indigo-200'
                                }`}
                              >
                                <div className="flex items-center gap-2">
                                  <BookOpen size={12} className={isGradeExpanded ? 'text-indigo-600' : 'text-slate-400'} />
                                  <span className="text-[9px] font-black uppercase tracking-widest">Lớp: {gradeName}</span>
                                </div>
                                <ChevronDown size={10} className={`transition-transform duration-300 ${isGradeExpanded ? 'rotate-180' : ''}`} />
                              </button>

                              <AnimatePresence>
                                {isGradeExpanded && (
                                  <motion.div 
                                    initial={{ height: 0, opacity: 0 }}
                                    animate={{ height: 'auto', opacity: 1 }}
                                    exit={{ height: 0, opacity: 0 }}
                                    className="overflow-hidden space-y-1 ml-2 pl-2 border-l border-indigo-100"
                                  >
                                    {subjectsInGrade.map(subj => {
                                      const subjKey = `${gradeName}-${subj}`;
                                      const isSubjExpanded = expandedSubjects.includes(subjKey);
                                      const banksInSubj = banksInGrade.filter(b => (b.subject || 'Chưa phân loại') === subj);

                                      return (
                                        <div key={subj} className="space-y-1">
                                          <button 
                                            onClick={() => toggleSubject(gradeName, subj)}
                                            className={`w-full flex items-center justify-between p-1.5 rounded-lg transition-all ${
                                              isSubjExpanded ? 'bg-purple-50/50 text-purple-600' : 'bg-white border border-slate-50 text-slate-400 hover:border-purple-200'
                                            }`}
                                          >
                                            <div className="flex items-center gap-2">
                                              <FileText size={10} className={isSubjExpanded ? 'text-purple-600' : 'text-slate-300'} />
                                              <span className="text-[9px] font-black uppercase tracking-widest">{subj}</span>
                                            </div>
                                            <ChevronDown size={10} className={`transition-transform duration-300 ${isSubjExpanded ? 'rotate-180' : ''}`} />
                                          </button>

                                          <AnimatePresence>
                                            {isSubjExpanded && (
                                              <motion.div 
                                                initial={{ height: 0, opacity: 0 }}
                                                animate={{ height: 'auto', opacity: 1 }}
                                                exit={{ height: 0, opacity: 0 }}
                                                className="overflow-hidden space-y-1 ml-2 pl-2 border-l border-purple-100"
                                              >
                                                {banksInSubj.map(bank => (
                                                  <button
                                                    key={bank.id}
                                                    onClick={() => setSelectedBankId(bank.id)}
                                                    className={`w-full text-left p-2 rounded-lg border transition-all ${
                                                      selectedBankId === bank.id
                                                        ? 'bg-white border-indigo-500 shadow-sm ring-1 ring-indigo-50 text-indigo-700'
                                                        : 'bg-white border-slate-50 text-slate-600 hover:border-indigo-200'
                                                    }`}
                                                  >
                                                    <div className="font-black text-[10px] leading-tight">{bank.name}</div>
                                                    <div className="text-[8px] font-black uppercase tracking-widest text-indigo-400 mt-0.5">
                                                      {bank.questions.length} câu hỏi
                                                    </div>
                                                  </button>
                                                ))}
                                              </motion.div>
                                            )}
                                          </AnimatePresence>
                                        </div>
                                      );
                                    })}
                                  </motion.div>
                                )}
                              </AnimatePresence>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    {/* No Repetition Checkbox */}
                    <label className="flex items-center gap-3 bg-gradient-to-r from-indigo-50/80 to-purple-50/60 px-4 py-3 rounded-xl border border-indigo-100/50 shadow-sm cursor-pointer hover:bg-white transition-all group">
                      <div className="relative flex items-center">
                        <input 
                          type="checkbox" 
                          checked={noRepetition}
                          onChange={(e) => setNoRepetition(e.target.checked)}
                          className="peer w-5 h-5 opacity-0 absolute cursor-pointer z-10"
                        />
                        <div className={`w-5 h-5 rounded-md border-2 transition-all flex items-center justify-center ${
                          noRepetition 
                            ? 'bg-gradient-to-br from-indigo-600 to-purple-600 border-transparent shadow-lg shadow-indigo-200' 
                            : 'bg-white border-slate-200 group-hover:border-indigo-400'
                        }`}>
                          {noRepetition && <Check size={12} className="text-white stroke-[4]" />}
                        </div>
                      </div>
                      <div className="flex flex-col">
                        <span className="text-xs font-black text-slate-700 group-hover:text-indigo-600 transition-colors">Gọi không lặp lại</span>
                      </div>
                    </label>

                    {/* Level Selector */}
                    <div className="space-y-1.5">
                      <label className="text-[9px] font-black text-indigo-500 uppercase tracking-widest px-1">Mức độ câu hỏi</label>
                      <button 
                        onClick={() => setShowLevelSelector(!showLevelSelector)}
                        className="w-full bg-gradient-to-r from-indigo-50/80 to-purple-50/60 px-3 py-2.5 rounded-xl shadow-sm border border-indigo-100/50 flex items-center justify-between group hover:bg-white transition-all"
                      >
                        <div className="flex items-center gap-2.5">
                          <div className="w-7 h-7 rounded-full bg-white border border-indigo-100 flex items-center justify-center shrink-0 shadow-sm">
                            <Star size={12} className="text-indigo-600" />
                          </div>
                          <span className="font-black text-slate-700 text-[11px] group-hover:text-indigo-600 transition-colors">
                            {gameLevels.length === Object.values(QuestionLevel).length 
                              ? 'Tất cả' 
                              : `${gameLevels.length} mức độ`}
                          </span>
                        </div>
                        <ChevronDown size={14} className="text-indigo-300 transition-transform duration-300 group-hover:text-indigo-500" />
                      </button>

                      <AnimatePresence>
                        {showLevelSelector && (
                          <motion.div 
                            initial={{ opacity: 0, height: 0 }}
                            animate={{ opacity: 1, height: 'auto' }}
                            exit={{ opacity: 0, height: 0 }}
                            className="overflow-hidden"
                          >
                            <div className="bg-white p-3 rounded-xl border border-indigo-50 shadow-inner space-y-1.5 mt-1.5">
                              {Object.values(QuestionLevel).map(level => {
                                const isActive = gameLevels.includes(level);
                                return (
                                  <label 
                                    key={level} 
                                    className="flex items-center gap-2.5 cursor-pointer group"
                                  >
                                    <div className="relative flex items-center">
                                      <input 
                                        type="checkbox" 
                                        checked={isActive}
                                        onChange={() => toggleLevel(level)}
                                        className="peer w-3.5 h-3.5 opacity-0 absolute cursor-pointer"
                                      />
                                      <div className={`w-3.5 h-3.5 rounded border transition-all flex items-center justify-center ${
                                        isActive 
                                          ? 'bg-indigo-600 border-indigo-600' 
                                          : 'bg-white border-slate-200 group-hover:border-indigo-400'
                                      }`}>
                                        {isActive && <Check size={8} className="text-white stroke-[4]" />}
                                      </div>
                                    </div>
                                    <span className={`text-[9px] font-black uppercase tracking-wider transition-colors ${
                                      isActive ? 'text-indigo-600' : 'text-slate-400 group-hover:text-indigo-600'
                                    }`}>
                                      {level}
                                    </span>
                                  </label>
                                );
                              })}
                            </div>
                          </motion.div>
                        )}
                      </AnimatePresence>
                    </div>
                  </div>

                  {/* Restart Button */}
                  <div className="pt-4 mt-auto border-t border-indigo-50">
                    <button 
                      onClick={resetGame}
                      className="w-full flex items-center justify-center gap-2.5 py-3 bg-slate-50 text-slate-400 hover:text-red-500 hover:bg-red-50 hover:border-red-100 rounded-xl border border-slate-100 shadow-sm transition-all text-[9px] font-black uppercase tracking-[0.2em] group"
                    >
                      <RotateCcw size={14} className="group-hover:rotate-180 transition-transform duration-500" /> 
                      Restart game
                    </button>
                  </div>
                </div>
              </div>
            </div>

            {selectedClass && selectedClass.students.length > 0 && availableStudents.length === 0 && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 backdrop-blur-sm p-4">
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center p-12 bg-white rounded-[3rem] shadow-2xl border border-white max-w-md relative overflow-hidden"
                >
                  <Trophy size={60} className="text-amber-500 mx-auto mb-6 animate-bounce" />
                  <h4 className="text-3xl font-black text-slate-800 tracking-tight">Tuyệt vời!</h4>
                  <p className="text-slate-500 mt-3 text-lg font-medium">Tất cả học sinh đã tham gia đầy đủ.</p>
                  <button 
                    onClick={resetGame}
                    className="mt-8 bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200"
                  >
                    Bắt đầu vòng mới
                  </button>
                </motion.div>
              </div>
            )}

            {selectedClass && selectedClass.students.length === 0 && (
              <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 backdrop-blur-sm p-4">
                <motion.div 
                  initial={{ scale: 0.9, opacity: 0 }}
                  animate={{ scale: 1, opacity: 1 }}
                  className="text-center p-12 bg-white rounded-[3rem] shadow-2xl border border-white max-w-md relative overflow-hidden"
                >
                  <Users size={60} className="text-indigo-500 mx-auto mb-6" />
                  <h4 className="text-2xl font-black text-slate-800 tracking-tight">Lớp chưa có học sinh</h4>
                  <p className="text-slate-500 mt-3 text-lg font-medium">Vui lòng thêm học sinh vào lớp này để bắt đầu trò chơi.</p>
                  <button 
                    onClick={onExit}
                    className="mt-8 bg-indigo-600 text-white px-10 py-4 rounded-2xl font-black text-lg hover:bg-indigo-700 transition-all shadow-xl shadow-indigo-200"
                  >
                    Quay lại quản lý
                  </button>
                </motion.div>
              </div>
            )}
          </motion.div>
        )}

        {gameState === 'result' && currentStudent && (
          <motion.div
            key="result"
            initial={{ opacity: 0, scale: 0.5 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0, scale: 1.5 }}
            className="flex flex-col items-center justify-center h-full text-center"
          >
            <div className="relative">
              <div className="absolute -inset-20 bg-indigo-500/20 blur-[100px] rounded-full animate-pulse" />
              <motion.h2 
                animate={{ 
                  scale: [1, 1.05, 1],
                }}
                transition={{ duration: 2, repeat: Infinity, ease: "easeInOut" }}
                className="text-7xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 drop-shadow-sm tracking-tight relative z-10"
              >
                {currentStudent.name}
              </motion.h2>
            </div>
          </motion.div>
        )}

        {gameState === 'question' && currentStudent && currentQuestion && (
          <motion.div
            key="question"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto space-y-2 pt-1 pb-4"
          >
            <div className="text-center mb-2">
              <span className="text-[8px] font-black text-indigo-400 uppercase tracking-[0.3em] mb-0.5 block">Đang trả lời</span>
              <h2 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 drop-shadow-sm tracking-tight">
                {currentStudent.name}
              </h2>
            </div>

            <div className="bg-gradient-to-br from-white to-indigo-50/30 p-5 rounded-[2rem] shadow-2xl shadow-indigo-100/20 border border-indigo-100/50 relative overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              
              <div className="flex justify-between items-start mb-4">
                <div className="flex gap-1.5">
                  <span className="px-2.5 py-0.5 bg-indigo-100/50 text-indigo-700 rounded-full text-[8px] font-black uppercase tracking-widest shadow-sm border border-indigo-200/50">
                    {currentQuestion.level}
                  </span>
                  <span className="px-2.5 py-0.5 bg-purple-100/50 text-purple-700 rounded-full text-[8px] font-black uppercase tracking-widest shadow-sm border border-purple-200/50">
                    {currentQuestion.type}
                  </span>
                </div>
                
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-1.5 bg-amber-50 px-2.5 py-0.5 rounded-full border border-amber-100 text-amber-700 font-black text-[10px] shadow-sm">
                    <Star size={12} fill="currentColor" />
                    <span>10 Điểm</span>
                  </div>
                  
                  <Timer 
                    duration={currentQuestion.timeLimit || 20} 
                    onTimeUp={() => toast.error('Hết thời gian!')} 
                    isActive={!showAnswer} 
                  />
                </div>
              </div>

              <div className="text-lg md:text-xl font-black text-slate-800 leading-tight mb-5 tracking-tight">
                <MarkdownRenderer content={currentQuestion.content} />
              </div>

              {currentQuestion.type === 'Đúng/Sai' ? (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 mb-2">
                  {['Đúng', 'Sai'].map((opt) => {
                    const isCorrect = opt === currentQuestion.answer;
                    const isSelected = opt === selectedOption;
                    
                    let borderClass = 'border-indigo-50 bg-white/60 text-slate-600';
                    if (showAnswer) {
                      if (isCorrect) borderClass = 'border-emerald-400/50 bg-emerald-50/80 text-emerald-700 shadow-sm shadow-emerald-100/50';
                      else if (isSelected) borderClass = 'border-red-400/50 bg-red-50/80 text-red-700';
                    } else if (isSelected) {
                      borderClass = 'border-indigo-400/50 bg-indigo-50/80 text-indigo-700';
                    }

                    return (
                      <button 
                        key={opt} 
                        disabled={showAnswer}
                        onClick={() => {
                          if (showAnswer) return;
                          setSelectedOption(opt);
                          setShowAnswer(true);
                          playSound('click');
                          
                          if (opt === currentQuestion.answer) {
                            handleScore(10);
                          } else {
                            playSound('lose');
                          }
                        }}
                        className={`p-3.5 rounded-xl border-2 transition-all flex items-center gap-3 text-left group ${borderClass} ${!showAnswer ? 'hover:border-indigo-400/50 hover:bg-white hover:scale-[1.01] shadow-sm' : ''}`}
                      >
                        <div className={`w-7 h-7 rounded-full border-2 flex items-center justify-center transition-all shrink-0 ${
                          isSelected 
                            ? 'border-indigo-600 bg-indigo-600 text-white' 
                            : 'border-slate-200 bg-white group-hover:border-indigo-400'
                        } ${showAnswer && isCorrect ? 'border-emerald-600 bg-emerald-600 text-white' : ''} ${showAnswer && isSelected && !isCorrect ? 'border-red-600 bg-red-600 text-white' : ''}`}>
                          {(isSelected || (showAnswer && isCorrect)) && (
                            opt === 'Đúng' ? <Check size={14} strokeWidth={4} /> : <X size={14} strokeWidth={4} />
                          )}
                        </div>
                        <span className="text-lg font-black">{opt}</span>
                      </button>
                    );
                  })}
                </div>
              ) : currentQuestion.options && currentQuestion.options.length > 0 && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5 mb-4">
                  {currentQuestion.options.map((opt, idx) => {
                    const isCorrect = opt === currentQuestion.answer;
                    const isSelected = opt === selectedOption;
                    
                    let borderClass = 'border-indigo-50 bg-white/60 text-slate-600';
                    if (showAnswer) {
                      if (isCorrect) borderClass = 'border-emerald-400/50 bg-emerald-50/80 text-emerald-700 shadow-sm shadow-emerald-100/50';
                      else if (isSelected) borderClass = 'border-red-400/50 bg-red-50/80 text-red-700';
                    } else if (isSelected) {
                      borderClass = 'border-indigo-400/50 bg-indigo-50/80 text-indigo-700';
                    }

                    return (
                      <button 
                        key={idx} 
                        disabled={showAnswer}
                        onClick={() => {
                          if (showAnswer) return;
                          setSelectedOption(opt);
                          setShowAnswer(true);
                          playSound('click');
                          
                          if (opt === currentQuestion.answer) {
                            handleScore(10);
                          } else {
                            playSound('lose');
                          }
                        }}
                        className={`p-3.5 rounded-xl border-2 transition-all flex items-start gap-3 text-left group ${borderClass} ${!showAnswer ? 'hover:border-indigo-400/50 hover:bg-white hover:scale-[1.01] shadow-sm' : ''}`}
                      >
                        <span className={`font-black shrink-0 w-8 h-8 rounded-lg flex items-center justify-center text-base transition-all ${
                          isSelected ? 'bg-indigo-600 text-white' : 'bg-slate-100 border border-slate-200 text-slate-500 group-hover:border-indigo-400'
                        } ${showAnswer && isCorrect ? 'bg-emerald-600 text-white border-none' : ''} ${showAnswer && isSelected && !isCorrect ? 'bg-red-600 text-white border-none' : ''}`}>
                          {String.fromCharCode(65 + idx)}
                        </span>
                        <div className="pt-1 text-base font-black leading-tight">
                          <MarkdownRenderer content={opt} />
                        </div>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="flex flex-wrap justify-center gap-3 mt-4">
              <button
                onClick={() => setShowAnswer(!showAnswer)}
                className="px-6 py-3 rounded-xl font-black bg-white border border-indigo-100 text-indigo-600 hover:bg-indigo-50 hover:border-indigo-300 transition-all flex items-center gap-2 shadow-sm text-sm"
              >
                <Eye size={18} /> {showAnswer ? 'Ẩn đáp án' : 'Hiện đáp án'}
              </button>

              <div className="relative">
                <button
                  onClick={handleContinue}
                  className="px-8 py-3 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white rounded-xl font-black text-sm hover:opacity-90 transition-all shadow-xl shadow-indigo-200/50 flex items-center gap-2 relative z-10 border border-white/10"
                >
                  <RotateCcw size={18} /> TIẾP TỤC
                </button>
                
                <AnimatePresence>
                  {showAnswer && (
                    <motion.div
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 10 }}
                      className="absolute -top-12 left-1/2 -translate-x-1/2 bg-indigo-600 text-white px-4 py-1.5 rounded-lg text-[9px] font-black shadow-2xl shadow-indigo-200 border border-indigo-500 whitespace-nowrap z-20 flex items-center gap-2"
                    >
                      <motion.div
                        animate={{ y: [0, 3, 0] }}
                        transition={{ duration: 1, repeat: Infinity }}
                      >
                        <ArrowDown size={12} />
                      </motion.div>
                      Quay lượt mới
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            {showAnswer && currentQuestion.explanation && (
              <motion.div 
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                className="bg-gradient-to-br from-white to-emerald-50/30 p-5 rounded-[2rem] text-slate-800 shadow-2xl shadow-emerald-100/20 relative overflow-hidden border border-emerald-100/50 mt-4"
              >
                <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-100/20 rounded-full blur-3xl -mr-16 -mt-16" />
                <div className="relative z-10">
                  <p className="text-xs font-black mb-2 flex items-center gap-2 text-emerald-700">
                    <div className="w-7 h-7 bg-emerald-100/50 rounded-lg flex items-center justify-center">
                      <BookOpen size={14} />
                    </div>
                    Giải thích:
                  </p>
                  <div className="text-sm font-black leading-relaxed text-slate-600">
                    <MarkdownRenderer content={currentQuestion.explanation} />
                  </div>
                </div>
              </motion.div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
