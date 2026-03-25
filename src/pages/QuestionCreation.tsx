import React, { useState } from 'react';
import { Upload, FileText, Image as ImageIcon, Sparkles, Loader2, CheckCircle2, Trash2, BookOpen, PlayCircle, CheckSquare, Square, Maximize2, X as CloseIcon, Check, X, Download, FileJson, FileCode, ChevronRight, ChevronDown, Code } from 'lucide-react';
import { useDropzone } from 'react-dropzone';
import { generateQuestionsFromContent, summarizeContent } from '../services/gemini';
import { Question, QuestionLevel, QuestionBank } from '../types';
import toast from 'react-hot-toast';
import { MarkdownRenderer } from '../components/MarkdownRenderer';
import { motion, AnimatePresence } from 'motion/react';
import { VirtualAssistant } from '../components/VirtualAssistant';
import jsPDF from 'jspdf';
import 'jspdf-autotable';
import mammoth from 'mammoth';

interface QuestionItemProps {
  question: Question;
  index: number;
}

const QuestionItem: React.FC<QuestionItemProps> = ({ question, index }) => {
  const [showRaw, setShowRaw] = useState(false);
  const q = question;
  const i = index;

  return (
    <div className="bg-white p-6 md:p-8 rounded-[2rem] border border-indigo-100/50 shadow-sm space-y-6 hover:shadow-md transition-shadow relative group/q">
      <div className="flex justify-between items-center">
        <div className="flex gap-2">
          <span className="px-4 py-1.5 bg-indigo-100/50 text-indigo-700 rounded-full text-[9px] font-black uppercase tracking-widest border border-indigo-200/50 shadow-sm">
            {q.level}
          </span>
          <span className="px-4 py-1.5 bg-purple-100/50 text-purple-700 rounded-full text-[9px] font-black uppercase tracking-widest border border-purple-200/50 shadow-sm">
            {q.type}
          </span>
          <button 
            onClick={() => setShowRaw(!showRaw)}
            className="px-4 py-1.5 bg-slate-100 text-slate-600 rounded-full text-[9px] font-black uppercase tracking-widest border border-slate-200 shadow-sm hover:bg-slate-200 transition-colors flex items-center gap-2"
            title="Toggle raw TeX/Markdown"
          >
            <Code size={10} /> {showRaw ? 'Xem kết quả' : 'Xem mã nguồn'}
          </button>
        </div>
        <span className="text-slate-200 font-black text-2xl italic">#{i + 1}</span>
      </div>

      <div className="text-xl md:text-2xl font-black text-slate-800 leading-tight tracking-tight">
        {showRaw ? (
          <pre className="p-4 bg-slate-50 rounded-xl text-xs font-mono whitespace-pre-wrap border border-slate-100 text-slate-600">
            {q.content}
          </pre>
        ) : (
          <MarkdownRenderer content={q.content} />
        )}
      </div>

      {q.options && q.options.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {q.options.map((opt, idx) => {
            const isCorrect = opt === q.answer;
            return (
              <div 
                key={idx}
                className={`p-4 md:p-6 rounded-2xl border-2 flex items-start gap-4 transition-all ${
                  isCorrect 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm shadow-emerald-100' 
                    : 'bg-slate-50/50 border-slate-100 text-slate-600'
                }`}
              >
                <span className={`w-8 h-8 rounded-xl flex items-center justify-center font-black text-base shrink-0 ${
                  isCorrect ? 'bg-emerald-600 text-white' : 'bg-white border border-slate-200 text-slate-400'
                }`}>
                  {String.fromCharCode(65 + idx)}
                </span>
                <div className="pt-1 font-black text-base leading-tight flex-1">
                  {showRaw ? (
                    <code className="text-xs font-mono bg-white/50 px-2 py-1 rounded">{opt}</code>
                  ) : (
                    <MarkdownRenderer content={opt} />
                  )}
                </div>
                {isCorrect && (
                  <div className="ml-auto w-6 h-6 bg-emerald-600 text-white rounded-full flex items-center justify-center shadow-md shrink-0">
                    <Check size={14} strokeWidth={4} />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {q.type === 'Đúng/Sai' && (
        <div className="grid grid-cols-2 gap-4">
          {['Đúng', 'Sai'].map((opt) => {
            const isCorrect = opt === q.answer;
            return (
              <div 
                key={opt}
                className={`p-4 md:p-6 rounded-2xl border-2 flex items-center gap-4 transition-all ${
                  isCorrect 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-700 shadow-sm shadow-emerald-100' 
                    : 'bg-slate-50/50 border-slate-100 text-slate-600'
                }`}
              >
                <div className={`w-8 h-8 rounded-full border-2 flex items-center justify-center shrink-0 ${
                  isCorrect ? 'border-emerald-600 bg-emerald-600 text-white' : 'border-slate-200 bg-white'
                }`}>
                  {isCorrect && <Check size={16} strokeWidth={4} />}
                </div>
                <span className="font-black text-xl">{opt}</span>
              </div>
            );
          })}
        </div>
      )}

      {q.explanation && (
        <div className="bg-amber-50/30 p-6 rounded-2xl border border-amber-100/50 relative overflow-hidden">
          <div className="absolute top-0 left-0 w-1 h-full bg-amber-400" />
          <p className="text-[9px] font-black text-amber-600 uppercase tracking-widest mb-3 flex items-center gap-2">
            <Sparkles size={14} className="text-amber-500" /> Giải thích chi tiết
          </p>
          <div className="text-base text-slate-600 font-black leading-relaxed">
            {showRaw ? (
              <pre className="p-3 bg-white/50 rounded-lg text-xs font-mono whitespace-pre-wrap">
                {q.explanation}
              </pre>
            ) : (
              <MarkdownRenderer content={q.explanation} />
            )}
          </div>
        </div>
      )}
    </div>
  );
};

interface QuestionCreationProps {
  questionBanks: QuestionBank[];
  setQuestionBanks: (banks: QuestionBank[]) => void;
  onStartGame: () => void;
  selectedBankId: string;
  onSelectBank: (id: string) => void;
}

export const QuestionCreation: React.FC<QuestionCreationProps> = ({ 
  questionBanks, 
  setQuestionBanks, 
  onStartGame,
  selectedBankId,
  onSelectBank
}) => {
  const [inputText, setInputText] = useState('');
  const [subject, setSubject] = useState('');
  const [grade, setGrade] = useState('');
  const [bankName, setBankName] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [summary, setSummary] = useState('');
  const [questionCount, setQuestionCount] = useState(20);
  const [timeLimit, setTimeLimit] = useState(20);
  const [selectedLevels, setSelectedLevels] = useState<QuestionLevel[]>(Object.values(QuestionLevel));
  const [showQuestionsModal, setShowQuestionsModal] = useState(false);
  const [isBankListExpanded, setIsBankListExpanded] = useState(true);
  const [expandedGrades, setExpandedGrades] = useState<string[]>([]);
  const [expandedSubjects, setExpandedSubjects] = useState<string[]>([]);
  const [expandedBankId, setExpandedBankId] = useState<string | null>(null);

  const grades = Array.from(new Set(questionBanks.map(b => b.grade || 'Chưa phân loại')));

  const selectedBank = questionBanks.find(b => b.id === selectedBankId);
  const questions = selectedBank?.questions || [];

  const exportToPDF = () => {
    if (!selectedBank) return;
    
    const doc = new jsPDF();
    
    // Note: Standard jsPDF fonts don't support Vietnamese well.
    // For a production app, we would embed a Unicode font.
    // Here we'll use a simple layout.
    
    doc.setFontSize(20);
    doc.text('NGAN HANG CAU HOI', 105, 20, { align: 'center' });
    
    doc.setFontSize(14);
    doc.text(`Ten: ${selectedBank.name.normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`, 20, 35);
    doc.text(`Mon: ${selectedBank.subject.normalize("NFD").replace(/[\u0300-\u036f]/g, "")}`, 20, 45);
    
    const tableData = selectedBank.questions.map((q, i) => [
      i + 1,
      q.content.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
      q.answer.normalize("NFD").replace(/[\u0300-\u036f]/g, ""),
      q.level
    ]);

    (doc as any).autoTable({
      startY: 55,
      head: [['STT', 'Noi dung', 'Dap an', 'Muc do']],
      body: tableData,
      theme: 'grid',
      headStyles: { fillColor: [79, 70, 229] },
      styles: { fontSize: 10 }
    });

    doc.save(`${selectedBank.name.replace(/\s+/g, '_')}.pdf`);
    toast.success('Đã xuất tệp PDF thành công! (Lưu ý: PDF hiện chưa hỗ trợ tiếng Việt có dấu đầy đủ)');
  };

  const onDrop = async (acceptedFiles: File[]) => {
    const file = acceptedFiles[0];
    if (!file) return;

    toast.loading('Đang đọc tệp tin...', { id: 'file-read' });
    
    // For simplicity in this demo, we'll handle text files and images
    // In a real app, we'd use a PDF library or send to a backend
    if (file.type === 'text/plain') {
      const text = await file.text();
      setInputText(text);
      toast.success('Đã đọc nội dung văn bản', { id: 'file-read' });
    } else if (file.type.startsWith('image/') || file.type === 'application/pdf') {
      const isPdf = file.type === 'application/pdf';
      const reader = new FileReader();
      reader.onload = async () => {
        const base64 = reader.result as string;
        setInputText(`[Nội dung từ ${isPdf ? 'PDF' : 'ảnh'}: ${file.name}]\n(Hệ thống AI sẽ tự động phân tích tệp này khi bạn nhấn Tạo câu hỏi)`);
        (window as any).lastUploadedFile = base64;
        toast.success(`Đã tải ${isPdf ? 'tệp PDF' : 'ảnh'} lên`, { id: 'file-read' });
      };
      reader.readAsDataURL(file);
    } else if (
      file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document' ||
      file.type === 'application/msword' ||
      file.name.endsWith('.docx') ||
      file.name.endsWith('.doc')
    ) {
      try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        setInputText(result.value);
        toast.success('Đã trích xuất nội dung từ tệp Word', { id: 'file-read' });
      } catch (error) {
        console.error(error);
        toast.error('Không thể đọc tệp Word', { id: 'file-read' });
      }
    } else {
      toast.error('Định dạng tệp không hỗ trợ', { id: 'file-read' });
    }
  };

  const { getRootProps, getInputProps, isDragActive } = useDropzone({ 
    onDrop,
    accept: {
      'text/plain': ['.txt'],
      'image/*': ['.png', '.jpg', '.jpeg'],
      'application/pdf': ['.pdf'],
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'],
      'application/msword': ['.doc']
    }
  } as any);

  const handleGenerate = async () => {
    if (!inputText.trim()) {
      toast.error('Vui lòng nhập nội dung hoặc tải tệp lên');
      return;
    }

    if (selectedLevels.length === 0) {
      toast.error('Vui lòng chọn ít nhất một mức độ câu hỏi');
      return;
    }

    setIsGenerating(true);
    const loadingToast = toast.loading('AI đang phân tích và tạo câu hỏi...');

    try {
      const lastFile = (window as any).lastUploadedFile;
      const [newQuestions, newSummary] = await Promise.all([
        generateQuestionsFromContent(inputText, questionCount, selectedLevels, timeLimit, lastFile),
        summarizeContent(inputText, lastFile)
      ]);

      const newBank: QuestionBank = {
        id: `bank-${Date.now()}`,
        name: bankName.trim() || `Ngân hàng ${subject || 'Chưa phân loại'}`,
        subject: subject.trim() || 'Chưa phân loại',
        grade: grade.trim(),
        createdAt: new Date().toISOString(),
        questions: newQuestions
      };

      setQuestionBanks([newBank, ...questionBanks]);
      onSelectBank(newBank.id);
      setExpandedBankId(newBank.id);
      setIsBankListExpanded(true);
      const bankGrade = newBank.grade || 'Chưa phân loại';
      const bankSubject = newBank.subject || 'Chưa phân loại';
      if (!expandedGrades.includes(bankGrade)) {
        setExpandedGrades([...expandedGrades, bankGrade]);
      }
      if (!expandedSubjects.includes(`${bankGrade}-${bankSubject}`)) {
        setExpandedSubjects([...expandedSubjects, `${bankGrade}-${bankSubject}`]);
      }
      setSummary(newSummary);
      (window as any).lastUploadedFile = null; // Clear after use
      toast.success(`Đã tạo thành công ${newQuestions.length} câu hỏi!`, { id: loadingToast });
    } catch (error) {
      console.error(error);
      toast.error('Có lỗi xảy ra khi kết nối với AI', { id: loadingToast });
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleBank = (bankId: string) => {
    setExpandedBankId(expandedBankId === bankId ? null : bankId);
    onSelectBank(bankId);
  };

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

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h2 className="text-2xl font-black bg-clip-text text-transparent bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 tracking-tight drop-shadow-sm">
          Tạo ngân hàng câu hỏi
        </h2>
        <p className="text-slate-500 font-black text-sm flex items-center gap-2">
          <Sparkles size={16} className="text-amber-400" />
          Sử dụng AI Gemini để tự động tạo câu hỏi từ nội dung bài học.
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-4">
            <div className="bg-gradient-to-br from-white to-indigo-50/30 p-4 rounded-3xl border border-indigo-100/50 shadow-xl shadow-indigo-100/20 space-y-4">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                  <div className="w-8 h-8 bg-gradient-to-br from-indigo-50 to-purple-50 text-indigo-600 rounded-full flex items-center justify-center border border-indigo-100 shadow-sm">
                    <FileText size={16} />
                  </div>
                  Nội dung bài học
                </h3>
                <div className="flex flex-wrap items-center gap-3 bg-white/60 backdrop-blur-sm p-1.5 rounded-xl border border-indigo-100/50 shadow-sm">
                  <div className="flex items-center gap-1.5 px-1.5">
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Lớp:</span>
                    <input
                      type="text"
                      value={grade}
                      onChange={(e) => setGrade(e.target.value)}
                      placeholder="VD: 12A1..."
                      className="w-16 bg-transparent font-black text-slate-700 outline-none placeholder:text-slate-300 text-xs"
                    />
                  </div>
                  <div className="w-px h-4 bg-indigo-100" />
                  <div className="flex items-center gap-1.5 px-1.5">
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Môn:</span>
                    <input
                      type="text"
                      value={subject}
                      onChange={(e) => setSubject(e.target.value)}
                      placeholder="VD: Toán..."
                      className="w-20 bg-transparent font-black text-slate-700 outline-none placeholder:text-slate-300 text-xs"
                    />
                  </div>
                  <div className="w-px h-4 bg-indigo-100" />
                  <div className="flex items-center gap-1.5 px-1.5">
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Tên bài:</span>
                    <input
                      type="text"
                      value={bankName}
                      onChange={(e) => setBankName(e.target.value)}
                      placeholder="VD: Bài 1..."
                      className="w-24 bg-transparent font-black text-slate-700 outline-none placeholder:text-slate-300 text-xs"
                    />
                  </div>
                  <div className="w-px h-4 bg-indigo-100" />
                  <div className="flex items-center gap-1.5 px-1.5">
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Số câu:</span>
                    <input
                      type="number"
                      min={1}
                      max={100}
                      value={questionCount}
                      onChange={(e) => setQuestionCount(Math.max(1, Math.min(100, Number(e.target.value))))}
                      className="w-10 bg-transparent font-black text-slate-700 outline-none text-xs"
                    />
                  </div>
                  <div className="w-px h-4 bg-indigo-100" />
                  <div className="flex items-center gap-1.5 px-1.5">
                    <span className="text-[9px] font-black text-indigo-400 uppercase tracking-widest">Giây:</span>
                    <input
                      type="number"
                      min={5}
                      max={300}
                      value={timeLimit}
                      onChange={(e) => setTimeLimit(Math.max(5, Math.min(300, Number(e.target.value))))}
                      className="w-10 bg-transparent font-black text-slate-700 outline-none text-xs"
                    />
                  </div>
                </div>
              </div>

            <div 
              {...getRootProps()} 
              className={`group border-2 border-dashed rounded-2xl p-4 text-center transition-all cursor-pointer ${
                isDragActive ? 'border-indigo-500 bg-indigo-50/50' : 'border-indigo-100 hover:border-indigo-400 hover:bg-white shadow-sm'
              }`}
            >
              <input {...getInputProps()} />
              <div className="flex flex-col items-center gap-2">
                <div className="w-12 h-12 bg-gradient-to-br from-indigo-50 to-purple-50 text-indigo-600 rounded-full flex items-center justify-center mb-1 group-hover:scale-110 transition-transform border border-indigo-100 shadow-sm">
                  <Upload size={20} />
                </div>
                <div>
                  <p className="text-sm font-black text-slate-800">Kéo thả hoặc nhấn để tải tệp</p>
                  <p className="text-indigo-400 font-black text-[8px] uppercase tracking-widest mt-1">Hỗ trợ: Ảnh (OCR), PDF, Word (.docx, .doc), Văn bản (.txt)</p>
                </div>
              </div>
            </div>

            <div className="relative group space-y-4">
              <div className="bg-indigo-50/30 p-3 rounded-2xl border border-indigo-100/50 shadow-sm">
                <p className="text-[9px] font-black text-indigo-400 uppercase tracking-widest mb-3 ml-1">Mức độ câu hỏi muốn tạo</p>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                  {Object.values(QuestionLevel).map((level) => (
                    <button
                      key={level}
                      onClick={() => {
                        if (selectedLevels.includes(level)) {
                          if (selectedLevels.length > 1) {
                            setSelectedLevels(selectedLevels.filter(l => l !== level));
                          }
                        } else {
                          setSelectedLevels([...selectedLevels, level]);
                        }
                      }}
                      className={`flex items-center gap-2 p-2 rounded-lg transition-all text-left border ${
                        selectedLevels.includes(level)
                          ? 'bg-gradient-to-r from-indigo-600 to-purple-600 border-transparent text-white shadow-lg shadow-indigo-200'
                          : 'bg-white border-indigo-100 text-slate-600 hover:border-indigo-400'
                      }`}
                    >
                      {selectedLevels.includes(level) ? <CheckSquare size={14} /> : <Square size={14} />}
                      <span className="text-[10px] font-black uppercase tracking-tight">{level}</span>
                    </button>
                  ))}
                </div>
              </div>

              <textarea
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                className="w-full h-32 p-4 rounded-2xl bg-white border border-indigo-100/50 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none resize-none text-slate-800 font-black leading-relaxed transition-all placeholder:text-slate-300 shadow-inner text-sm"
                placeholder="Hoặc dán nội dung bài học trực tiếp vào đây..."
              />
              <div className="absolute bottom-4 right-4">
                <button
                  onClick={handleGenerate}
                  disabled={isGenerating}
                  className="bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white px-6 py-2.5 rounded-xl font-black text-sm flex items-center gap-2 hover:opacity-90 shadow-xl shadow-indigo-200/50 transition-all hover:scale-105 active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed border border-white/10"
                >
                  {isGenerating ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Đang tạo...
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} /> TẠO CÂU HỎI AI
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>

          {summary && (
            <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xl shadow-indigo-100/30 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-48 h-48 bg-indigo-50 rounded-full blur-3xl -mr-24 -mt-24" />
              <div className="relative z-10">
                <h3 className="text-base font-black flex items-center gap-2 mb-4 text-slate-900">
                  <div className="w-8 h-8 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg">
                    <CheckCircle2 size={18} />
                  </div>
                  Tóm tắt kiến thức trọng tâm
                </h3>
                <div className="text-slate-600 text-sm leading-relaxed font-black">
                  <MarkdownRenderer content={summary} />
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="space-y-6">
          <div className="bg-gradient-to-br from-white to-indigo-50/30 p-4 rounded-3xl border border-indigo-100/50 shadow-xl shadow-indigo-100/20 flex flex-col h-full max-h-[850px]">
            <button 
              onClick={() => setIsBankListExpanded(!isBankListExpanded)}
              className="flex items-center justify-between mb-4 px-1 w-full group/main"
            >
              <h3 className="text-base font-black text-slate-800 flex items-center gap-2">
                <div className={`w-8 h-8 rounded-lg flex items-center justify-center shadow-lg transition-all ${
                  isBankListExpanded ? 'bg-indigo-600 text-white' : 'bg-white border border-indigo-100 text-indigo-400'
                }`}>
                  <BookOpen size={16} />
                </div>
                Ngân hàng câu hỏi
              </h3>
              <div className="flex items-center gap-2">
                <span className="text-[9px] font-black text-indigo-600 bg-indigo-100/50 px-2 py-0.5 rounded-full border border-indigo-200/50 shadow-sm">
                  {questionBanks.length}
                </span>
                <ChevronDown size={16} className={`text-slate-400 transition-transform duration-300 ${isBankListExpanded ? 'rotate-180' : ''}`} />
              </div>
            </button>

            <AnimatePresence>
              {isBankListExpanded && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  className="flex-1 overflow-y-auto pr-2 custom-scrollbar space-y-4"
                >
                  {grades.length === 0 ? (
                    <div className="flex flex-col items-center justify-center h-64 text-slate-500 text-center">
                      <div className="w-16 h-16 bg-gradient-to-br from-indigo-50 to-purple-50 rounded-full flex items-center justify-center mb-4 border border-indigo-100 shadow-sm">
                        <BookOpen size={32} className="text-indigo-400 opacity-60" />
                      </div>
                      <p className="font-black text-slate-800">Chưa có ngân hàng nào</p>
                      <p className="text-[10px] font-black uppercase tracking-widest mt-2 max-w-[180px] text-indigo-400">Hãy tạo mới bằng AI từ nội dung bài học.</p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      {grades.map(gradeName => {
                        const isGradeExpanded = expandedGrades.includes(gradeName);
                        const banksInGrade = questionBanks.filter(b => (b.grade || 'Chưa phân loại') === gradeName);
                        const subjectsInGrade = Array.from(new Set(banksInGrade.map(b => b.subject || 'Chưa phân loại')));

                        return (
                          <div key={gradeName} className="space-y-1.5">
                            <button 
                              onClick={() => toggleGrade(gradeName)}
                              className={`w-full flex items-center justify-between p-2 rounded-xl transition-all ${
                                isGradeExpanded ? 'bg-indigo-50/50 text-indigo-600' : 'bg-white border border-slate-100 text-slate-500 hover:border-indigo-200'
                              }`}
                            >
                              <div className="flex items-center gap-2">
                                <div className={`w-7 h-7 rounded-lg flex items-center justify-center transition-colors ${
                                  isGradeExpanded ? 'bg-indigo-600 text-white' : 'bg-slate-50 text-slate-400'
                                }`}>
                                  <BookOpen size={14} />
                                </div>
                                <span className="text-[10px] font-black uppercase tracking-widest">Lớp: {gradeName}</span>
                              </div>
                              <div className="flex items-center gap-1.5">
                                <span className="text-[9px] font-black opacity-40">{banksInGrade.length}</span>
                                <ChevronRight size={12} className={`transition-transform duration-300 ${isGradeExpanded ? 'rotate-90' : ''}`} />
                              </div>
                            </button>

                            <AnimatePresence>
                              {isGradeExpanded && (
                                <motion.div 
                                  initial={{ height: 0, opacity: 0 }}
                                  animate={{ height: 'auto', opacity: 1 }}
                                  exit={{ height: 0, opacity: 0 }}
                                  className="overflow-hidden space-y-1.5 ml-3 pl-3 border-l-2 border-indigo-100"
                                >
                                  {subjectsInGrade.map(subj => {
                                    const subjKey = `${gradeName}-${subj}`;
                                    const isSubjExpanded = expandedSubjects.includes(subjKey);
                                    const banksInSubj = banksInGrade.filter(b => (b.subject || 'Chưa phân loại') === subj);

                                    return (
                                      <div key={subj} className="space-y-1.5">
                                        <button 
                                          onClick={() => toggleSubject(gradeName, subj)}
                                          className={`w-full flex items-center justify-between p-2 rounded-xl transition-all ${
                                            isSubjExpanded ? 'bg-purple-50/50 text-purple-600' : 'bg-white border border-slate-100 text-slate-500 hover:border-purple-200'
                                          }`}
                                        >
                                          <div className="flex items-center gap-2">
                                            <div className={`w-6 h-6 rounded-lg flex items-center justify-center transition-colors ${
                                              isSubjExpanded ? 'bg-purple-600 text-white' : 'bg-slate-50 text-slate-400'
                                            }`}>
                                              <FileText size={12} />
                                            </div>
                                            <span className="text-[10px] font-black uppercase tracking-widest">{subj}</span>
                                          </div>
                                          <div className="flex items-center gap-1.5">
                                            <span className="text-[9px] font-black opacity-40">{banksInSubj.length}</span>
                                            <ChevronRight size={12} className={`transition-transform duration-300 ${isSubjExpanded ? 'rotate-90' : ''}`} />
                                          </div>
                                        </button>

                                        <AnimatePresence>
                                          {isSubjExpanded && (
                                            <motion.div 
                                              initial={{ height: 0, opacity: 0 }}
                                              animate={{ height: 'auto', opacity: 1 }}
                                              exit={{ height: 0, opacity: 0 }}
                                              className="overflow-hidden space-y-1.5 ml-3 pl-3 border-l-2 border-purple-100"
                                            >
                                              {banksInSubj.map(bank => {
                                                const isBankExpanded = expandedBankId === bank.id;
                                                return (
                                                  <div key={bank.id} className="space-y-1.5">
                                                    <div 
                                                      onClick={() => toggleBank(bank.id)}
                                                      className={`group flex items-center justify-between p-2 rounded-lg border cursor-pointer transition-all ${
                                                        isBankExpanded 
                                                          ? 'bg-white border-indigo-500 shadow-md ring-2 ring-indigo-50' 
                                                          : 'bg-white border-slate-100 hover:border-indigo-300'
                                                      }`}
                                                    >
                                                      <div className="flex flex-col">
                                                        <span className="font-black text-xs text-slate-700">{bank.name}</span>
                                                        <span className="text-[8px] font-black uppercase tracking-widest text-indigo-400 mt-0.5">
                                                          {bank.questions.length} câu hỏi
                                                        </span>
                                                      </div>
                                                      <div className="flex items-center gap-1">
                                                        <button 
                                                          onClick={(e) => {
                                                            e.stopPropagation();
                                                            if (confirm('Xóa ngân hàng này?')) {
                                                              const updated = questionBanks.filter(b => b.id !== bank.id);
                                                              setQuestionBanks(updated);
                                                              if (selectedBankId === bank.id) onSelectBank(updated[0]?.id || '');
                                                            }
                                                          }}
                                                          className="p-1 text-slate-300 hover:text-red-500 hover:bg-red-50 rounded-md transition-all opacity-0 group-hover:opacity-100"
                                                        >
                                                          <Trash2 size={12} />
                                                        </button>
                                                        <ChevronDown size={12} className={`text-slate-400 transition-transform duration-300 ${isBankExpanded ? 'rotate-180' : ''}`} />
                                                      </div>
                                                    </div>

                                                    <AnimatePresence>
                                                      {isBankExpanded && (
                                                        <motion.div 
                                                          initial={{ height: 0, opacity: 0 }}
                                                          animate={{ height: 'auto', opacity: 1 }}
                                                          exit={{ height: 0, opacity: 0 }}
                                                          className="overflow-hidden space-y-2"
                                                        >
                                                          <div className="grid grid-cols-1 gap-2 py-2">
                                                            {bank.questions.slice(0, 5).map((q, idx) => (
                                                              <div key={q.id} className="p-3 bg-slate-50/50 rounded-xl border border-slate-100 text-[11px] font-medium text-slate-600 leading-relaxed overflow-hidden">
                                                                <div className="flex gap-2">
                                                                  <span className="font-black text-indigo-500 shrink-0">{idx + 1}.</span>
                                                                  <div className="flex-1 min-w-0">
                                                                    <MarkdownRenderer 
                                                                      content={q.content.length > 100 ? q.content.substring(0, 100) + '...' : q.content} 
                                                                      className="line-clamp-3"
                                                                    />
                                                                  </div>
                                                                </div>
                                                              </div>
                                                            ))}
                                                            {bank.questions.length > 5 && (
                                                              <button 
                                                                onClick={() => setShowQuestionsModal(true)}
                                                                className="w-full py-2 text-[10px] font-black text-indigo-600 hover:bg-indigo-50 rounded-lg transition-colors uppercase tracking-widest"
                                                              >
                                                                Xem thêm {bank.questions.length - 5} câu hỏi...
                                                              </button>
                                                            )}
                                                          </div>
                                                          
                                                          <div className="flex gap-2 pt-2">
                                                            <button
                                                              onClick={() => onStartGame()}
                                                              className="flex-1 bg-indigo-600 text-white py-2 rounded-lg font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-indigo-700 transition-all"
                                                            >
                                                              <PlayCircle size={14} /> Bắt đầu
                                                            </button>
                                                            <button
                                                              onClick={() => setShowQuestionsModal(true)}
                                                              className="p-2 bg-white border border-indigo-100 text-indigo-600 rounded-lg hover:bg-indigo-50 transition-all"
                                                              title="Xem chi tiết"
                                                            >
                                                              <Maximize2 size={14} />
                                                            </button>
                                                          </div>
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
                                </motion.div>
                              )}
                            </AnimatePresence>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {showQuestionsModal && selectedBank && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowQuestionsModal(false)}
              className="absolute inset-0 bg-slate-900/80 backdrop-blur-xl"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.98 }}
              className="relative w-full h-full md:w-[96vw] md:h-[94vh] bg-white md:rounded-[3rem] shadow-2xl overflow-hidden flex flex-col"
            >
              {/* Modal Header */}
              <div className="p-6 md:p-10 border-b border-slate-100 flex justify-between items-center bg-gradient-to-r from-indigo-50/30 via-white to-purple-50/30">
                <div className="flex items-center gap-6">
                  <div className="w-14 h-14 bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-2xl flex items-center justify-center shadow-xl shadow-indigo-200">
                    <BookOpen size={28} />
                  </div>
                  <div>
                    <h3 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight">{selectedBank.name}</h3>
                    <p className="text-indigo-400 font-black text-xs uppercase tracking-widest mt-1">
                      {selectedBank.subject} {selectedBank.grade ? `• Lớp ${selectedBank.grade}` : ''} • {questions.length} câu hỏi hệ thống
                    </p>
                  </div>
                </div>
                
                <div className="flex items-center gap-4">
                  <button 
                    onClick={() => setShowQuestionsModal(false)}
                    className="w-14 h-14 rounded-2xl bg-white border border-slate-100 text-slate-400 hover:text-red-500 hover:bg-red-50 transition-all flex items-center justify-center shadow-sm group"
                  >
                    <CloseIcon size={28} className="group-hover:rotate-90 transition-transform duration-300" />
                  </button>
                </div>
              </div>

              {/* Modal Content */}
              <div className="flex-1 overflow-y-auto p-6 md:p-12 custom-scrollbar space-y-8 bg-slate-50/20">
                <div className="max-w-5xl mx-auto space-y-8">
                  {questions.map((q, i) => (
                    <QuestionItem key={q.id} question={q} index={i} />
                  ))}
                </div>
              </div>

              {/* Modal Footer */}
              <div className="p-8 md:p-10 border-t border-slate-100 bg-white flex flex-col md:flex-row items-center justify-center gap-6 shadow-[0_-10px_40px_rgba(0,0,0,0.02)]">
                <button
                  onClick={onStartGame}
                  className="w-full md:w-auto bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white px-12 py-5 rounded-2xl font-black text-xl flex items-center justify-center gap-4 hover:opacity-90 shadow-2xl shadow-indigo-200/50 transition-all hover:scale-105 active:scale-95 border border-white/10"
                >
                  <PlayCircle size={32} /> BẮT ĐẦU TIẾT HỌC NGAY
                </button>
                
                <button
                  onClick={exportToPDF}
                  className="w-full md:w-auto bg-white border-2 border-indigo-100 text-indigo-600 px-12 py-5 rounded-2xl font-black text-xl flex items-center justify-center gap-4 hover:bg-indigo-50 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-100/20"
                >
                  <FileCode size={32} /> XUẤT PDF
                </button>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
      
    </div>
  );
};
