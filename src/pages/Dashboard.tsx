import React from 'react';
import { Users, BookOpen, PlayCircle, Trophy, ArrowRight, Sparkles, FileText, CheckSquare, Square } from 'lucide-react';
import { QuestionBank, QuestionLevel } from '../types';

interface DashboardProps {
  stats: {
    classes: number;
    questions: number;
    sessions: number;
  };
  onNavigate: (tab: string) => void;
  questionBanks: QuestionBank[];
  selectedBankId: string;
  onSelectBank: (id: string) => void;
  selectedLevels: QuestionLevel[];
  onSelectLevels: (levels: QuestionLevel[]) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ 
  stats, 
  onNavigate, 
  questionBanks, 
  selectedBankId, 
  onSelectBank,
  selectedLevels,
  onSelectLevels
}) => {
  const grades = Array.from(new Set(questionBanks.map(b => b.grade || 'Chưa phân loại')));

  const toggleLevel = (level: QuestionLevel) => {
    if (selectedLevels.includes(level)) {
      if (selectedLevels.length > 1) {
        onSelectLevels(selectedLevels.filter(l => l !== level));
      }
    } else {
      onSelectLevels([...selectedLevels, level]);
    }
  };
  const cards = [
    { id: 'classes', label: 'Lớp học', value: stats.classes, icon: Users, color: 'from-blue-500 to-indigo-600', text: 'Quản lý danh sách học sinh' },
    { id: 'questions', label: 'Câu hỏi', value: stats.questions, icon: BookOpen, color: 'from-emerald-400 to-teal-600', text: 'Tạo ngân hàng câu hỏi AI' },
    { id: 'game', label: 'Lượt chơi', value: stats.sessions, icon: PlayCircle, color: 'from-purple-500 to-pink-600', text: 'Bắt đầu vòng quay may mắn' },
  ];

  return (
    <div className="space-y-12">
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <h2 className="text-4xl font-black text-slate-800 tracking-tight">Chào mừng Thầy/Cô!</h2>
          <p className="text-slate-500 mt-2 text-lg">Hệ thống hỗ trợ giảng dạy tương tác bằng AI.</p>
        </div>
        <div className="bg-white/50 backdrop-blur-sm px-4 py-2 rounded-2xl border border-white/40 text-xs font-bold text-slate-400 uppercase tracking-widest">
          {new Date().toLocaleDateString('vi-VN', { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
        {cards.map((card) => (
          <div key={card.id} className="group bg-white/60 backdrop-blur-md p-8 rounded-[2.5rem] border border-white/40 shadow-sm hover:shadow-2xl hover:shadow-indigo-100/30 transition-all duration-500 hover:-translate-y-2">
            <div className={`w-16 h-16 bg-gradient-to-br ${card.color} rounded-2xl flex items-center justify-center text-white mb-6 shadow-xl shadow-slate-200 group-hover:scale-110 transition-transform duration-500`}>
              <card.icon size={32} />
            </div>
            <p className="text-slate-400 text-xs font-black uppercase tracking-[0.2em] mb-1">{card.label}</p>
            <p className="text-5xl font-black text-slate-800 tracking-tighter">{card.value}</p>
            <p className="text-slate-500 text-sm mt-6 leading-relaxed">{card.text}</p>
            <button 
              onClick={() => onNavigate(card.id)}
              className="mt-8 flex items-center gap-2 text-indigo-600 font-bold hover:gap-4 transition-all group/btn"
            >
              Khám phá ngay <ArrowRight size={20} className="group-hover/btn:translate-x-1 transition-transform" />
            </button>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-gradient-to-br from-indigo-600 to-purple-700 rounded-[3rem] p-12 text-white relative overflow-hidden shadow-2xl shadow-indigo-200 group">
          <div className="relative z-10">
            <h3 className="text-3xl font-black mb-6 tracking-tight">Mẹo nhỏ cho tiết học sôi nổi</h3>
            <ul className="space-y-6">
              {[
                "Sử dụng tính năng OCR để quét nhanh bài tập từ sách giáo khoa.",
                "Kết hợp câu hỏi 'Hỏi nhanh' để tăng tính cạnh tranh giữa các tổ.",
                "Lưu điểm số để theo dõi sự tiến bộ của học sinh qua từng tuần."
              ].map((tip, i) => (
                <li key={i} className="flex gap-4 items-start">
                  <div className="w-8 h-8 bg-white/20 backdrop-blur-md rounded-full flex items-center justify-center flex-shrink-0 font-bold text-sm">
                    {i + 1}
                  </div>
                  <p className="text-indigo-50 font-medium leading-relaxed">{tip}</p>
                </li>
              ))}
            </ul>
            <button 
              onClick={() => onNavigate('questions')}
              className="mt-10 bg-white text-indigo-900 px-10 py-4 rounded-2xl font-black hover:bg-indigo-50 transition-all hover:scale-105 active:scale-95 shadow-xl"
            >
              Bắt đầu ngay
            </button>
          </div>
          
          {/* Decorative elements */}
          <div className="absolute top-[-50px] right-[-50px] w-80 h-80 bg-white/10 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-1000" />
          <div className="absolute bottom-[-50px] left-[-50px] w-64 h-64 bg-pink-500/20 rounded-full blur-3xl group-hover:scale-110 transition-transform duration-1000" />
        </div>

        <div className="bg-white/40 backdrop-blur-md rounded-[3rem] p-12 border border-white/60 flex flex-col justify-center items-center text-center space-y-6">
          <div className="w-24 h-24 bg-indigo-100 text-indigo-600 rounded-full flex items-center justify-center shadow-inner">
            <Sparkles size={48} />
          </div>
          <h3 className="text-2xl font-black text-slate-800">Sẵn sàng bùng nổ?</h3>
          
          <div className="w-full max-w-xs space-y-4">
            <div className="space-y-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-left ml-2">Ngân hàng câu hỏi</p>
              <div className="bg-white/80 backdrop-blur-md px-6 py-4 rounded-[2rem] border border-white shadow-lg flex items-center gap-3 w-full">
                <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center shrink-0">
                  <FileText size={20} />
                </div>
                <div className="flex flex-col flex-1 min-w-0 text-left">
                  <select
                    value={selectedBankId}
                    onChange={(e) => onSelectBank(e.target.value)}
                    className="bg-transparent font-black text-slate-700 outline-none text-sm cursor-pointer w-full truncate"
                  >
                    {grades.map(grade => (
                      <optgroup key={grade} label={`Lớp: ${grade}`} className="font-black text-indigo-500">
                        {Array.from(new Set(questionBanks.filter(b => (b.grade || 'Chưa phân loại') === grade).map(b => b.subject || 'Chưa phân loại'))).map(subj => (
                          <optgroup key={`${grade}-${subj}`} label={`  ${subj}`} className="font-bold text-slate-400 ml-4">
                            {questionBanks
                              .filter(b => (b.grade || 'Chưa phân loại') === grade && (b.subject || 'Chưa phân loại') === subj)
                              .map(b => (
                                <option key={b.id} value={b.id} className="text-slate-700 ml-8">{b.name}</option>
                              ))}
                          </optgroup>
                        ))}
                      </optgroup>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest text-left ml-2">Mức độ câu hỏi</p>
              <div className="bg-white/80 backdrop-blur-md p-4 rounded-[2rem] border border-white shadow-lg grid grid-cols-2 gap-2">
                {Object.values(QuestionLevel).map((level) => (
                  <button
                    key={level}
                    onClick={() => toggleLevel(level)}
                    className={`flex items-center gap-2 p-2 rounded-xl transition-all text-left ${
                      selectedLevels.includes(level)
                        ? 'bg-indigo-50 text-indigo-600'
                        : 'text-slate-400 hover:bg-slate-50'
                    }`}
                  >
                    {selectedLevels.includes(level) ? <CheckSquare size={16} /> : <Square size={16} />}
                    <span className="text-[10px] font-black uppercase tracking-tighter">{level}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>

          <button 
            onClick={() => onNavigate('game')}
            className="bg-slate-800 text-white px-10 py-4 rounded-2xl font-black hover:bg-slate-900 transition-all hover:scale-105 active:scale-95 shadow-xl w-full max-w-xs"
          >
            Mở vòng quay
          </button>
        </div>
      </div>
    </div>
  );
};
