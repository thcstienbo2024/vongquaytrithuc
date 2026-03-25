import React, { useState, useRef } from 'react';
import { Plus, Trash2, Users, Save, FileSpreadsheet, Upload, ClipboardPaste, Loader2, Check, Bot, ChevronDown, Pencil, FileText, Type } from 'lucide-react';
import { ClassData, Student } from '../types';
import { extractTextFromBlob } from '../services/gemini';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';
import * as mammoth from 'mammoth';

interface ClassManagementProps {
  classes: ClassData[];
  setClasses: (classes: ClassData[]) => void;
}

export const ClassManagement: React.FC<ClassManagementProps> = ({ classes, setClasses }) => {
  const [newClassName, setNewClassName] = useState('');
  const [studentInput, setStudentInput] = useState('');
  const [editingClass, setEditingClass] = useState<ClassData | null>(null);
  const [isExtracting, setIsExtracting] = useState(false);
  const [classSearch, setClassSearch] = useState('');
  const [isManualEntry, setIsManualEntry] = useState(false);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renamingValue, setRenamingValue] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredClasses = classes.filter(c => 
    c.name.toLowerCase().includes(classSearch.toLowerCase())
  );

  const addClass = () => {
    if (!newClassName.trim()) return;
    const newClass: ClassData = {
      id: `class-${Date.now()}`,
      name: newClassName,
      students: [],
    };
    setClasses([...classes, newClass]);
    setNewClassName('');
  };

  const deleteClass = (id: string) => {
    setClasses(classes.filter((c) => c.id !== id));
  };

  const startRenaming = (e: React.MouseEvent, c: ClassData) => {
    e.stopPropagation();
    setRenamingId(c.id);
    setRenamingValue(c.name);
  };

  const saveClassName = (e: React.MouseEvent | React.FormEvent, id: string) => {
    e.stopPropagation();
    if (!renamingValue.trim()) {
      setRenamingId(null);
      return;
    }
    const updatedClasses = classes.map(c => 
      c.id === id ? { ...c, name: renamingValue.trim() } : c
    );
    setClasses(updatedClasses);
    if (editingClass?.id === id) {
      setEditingClass({ ...editingClass, name: renamingValue.trim() });
    }
    setRenamingId(null);
    toast.success('Đã đổi tên lớp!');
  };

  const saveStudents = () => {
    if (!editingClass) return;
    
    const names = studentInput
      .split('\n')
      .map((n) => n.trim())
      .filter((n) => n !== '');
    
    const students: Student[] = names.map((name, index) => ({
      id: `student-${Date.now()}-${index}`,
      name,
      score: 0,
    }));

    const updatedClasses = classes.map((c) => 
      c.id === editingClass.id ? { ...c, students } : c
    );
    
    setClasses(updatedClasses);
    setEditingClass(null);
    setStudentInput('');
    setIsManualEntry(false);
  };

  const handleFileUpload = async (file: File) => {
    const fileExt = file.name.split('.').pop()?.toLowerCase();
    
    if (fileExt === 'xlsx' || fileExt === 'xls') {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target?.result as ArrayBuffer);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[firstSheetName];
          const jsonData = XLSX.utils.sheet_to_json(worksheet, { header: 1 }) as any[][];
          
          const names = jsonData
            .flat()
            .map(cell => String(cell).trim())
            .filter(name => name && name !== 'undefined' && name !== 'null');
          
          setStudentInput(names.join('\n'));
          setIsManualEntry(true);
          toast.success('Đã tải danh sách từ tệp Excel!');
        } catch (error) {
          console.error(error);
          toast.error('Không thể đọc tệp Excel này.');
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (fileExt === 'docx') {
      setIsExtracting(true);
      const reader = new FileReader();
      reader.onload = async (e) => {
        try {
          const arrayBuffer = e.target?.result as ArrayBuffer;
          const result = await mammoth.extractRawText({ arrayBuffer });
          setStudentInput(result.value);
          setIsManualEntry(true);
          toast.success('Đã tải danh sách từ tệp Word!');
        } catch (error) {
          console.error(error);
          toast.error('Không thể đọc tệp Word này.');
        } finally {
          setIsExtracting(false);
        }
      };
      reader.readAsArrayBuffer(file);
    } else if (file.type === 'text/plain' || file.type === 'text/csv') {
      const reader = new FileReader();
      reader.onload = (event) => {
        const content = event.target?.result as string;
        setStudentInput(content);
        setIsManualEntry(true);
        toast.success('Đã tải danh sách từ tệp văn bản!');
      };
      reader.readAsText(file);
    } else {
      setIsExtracting(true);
      const loadingToast = toast.loading('AI đang trích xuất danh sách từ tệp...');
      
      const reader = new FileReader();
      reader.onload = async () => {
        try {
          const base64 = reader.result as string;
          const extractedText = await extractTextFromBlob(base64, file.type);
          setStudentInput(extractedText);
          setIsManualEntry(true);
          toast.success('AI đã trích xuất danh sách thành công!', { id: loadingToast });
        } catch (error) {
          console.error(error);
          toast.error('Không thể trích xuất dữ liệu từ tệp này.', { id: loadingToast });
        } finally {
          setIsExtracting(false);
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const onFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      handleFileUpload(file);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files?.[0];
    if (file) {
      handleFileUpload(file);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
  };

  const handlePaste = async (e: React.ClipboardEvent) => {
    const items = e.clipboardData.items;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type.indexOf('image') !== -1) {
        const blob = items[i].getAsFile();
        if (blob) {
          handleFileUpload(blob);
          return;
        }
      }
    }
  };

  const handlePasteFromClipboard = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setStudentInput(text);
        setIsManualEntry(true);
        toast.success('Đã dán danh sách từ bộ nhớ tạm!');
      } else {
        toast.error('Bộ nhớ tạm trống!');
      }
    } catch (err) {
      toast.error('Không thể truy cập bộ nhớ tạm. Hãy dán thủ công (Ctrl+V).');
    }
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white/40 backdrop-blur-md p-6 rounded-[2.5rem] border border-white/40 shadow-sm">
        <div>
          <h2 className="text-2xl md:text-3xl font-black text-slate-800 tracking-tight flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-indigo-600 to-purple-600 text-white rounded-xl flex items-center justify-center shadow-lg shadow-indigo-200">
              <Users size={22} />
            </div>
            Quản lý lớp học
          </h2>
          <p className="text-slate-500 mt-1 text-sm font-medium">Thêm lớp và danh sách học sinh để bắt đầu trò chơi.</p>
        </div>
        <div className="flex bg-white p-1.5 rounded-2xl border border-slate-100 shadow-inner gap-2 w-full md:w-auto">
          <input
            type="text"
            value={newClassName}
            onChange={(e) => setNewClassName(e.target.value)}
            placeholder="Tên lớp (VD: 9A1)"
            className="px-4 py-2 bg-transparent font-bold text-slate-700 outline-none flex-1 md:w-40 text-sm"
          />
          <button
            onClick={addClass}
            className="bg-gradient-to-r from-indigo-600 to-purple-600 text-white px-6 py-2 rounded-xl font-black text-sm flex items-center gap-2 hover:opacity-90 transition-all hover:scale-105 active:scale-95 shadow-lg shadow-indigo-200"
          >
            <Plus size={18} /> Thêm lớp
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-5 space-y-4">
          <div className="flex flex-col gap-3 px-2">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-black text-slate-400 uppercase tracking-widest flex items-center gap-2">
                Danh sách lớp ({classes.length})
              </h3>
              <div className="flex items-center gap-2">
                <div className="relative">
                  <input
                    type="text"
                    value={classSearch}
                    onChange={(e) => setClassSearch(e.target.value)}
                    placeholder="Tìm lớp..."
                    className="pl-8 pr-3 py-1.5 bg-white border border-slate-100 rounded-xl text-[10px] font-black uppercase tracking-widest outline-none focus:ring-2 focus:ring-indigo-500/20 w-32 transition-all"
                  />
                  <Users size={12} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-300" />
                </div>
              </div>
            </div>
          </div>
          
          {filteredClasses.length === 0 ? (
            <div className="bg-white/40 backdrop-blur-md p-12 rounded-[2.5rem] border border-dashed border-slate-200 text-center">
              <div className="w-16 h-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4 opacity-40">
                <Users size={32} className="text-slate-400" />
              </div>
              <p className="text-slate-400 font-bold text-sm leading-relaxed">
                {classSearch ? 'Không tìm thấy lớp nào.' : 'Chưa có lớp học nào.'}<br/>
                {classSearch ? 'Hãy thử từ khóa khác.' : 'Hãy thêm lớp mới ở trên.'}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[600px] overflow-y-auto pr-2 custom-scrollbar">
              {filteredClasses.map((c) => {
                const isSelected = editingClass?.id === c.id;
                return (
                  <div 
                    key={c.id} 
                    className={`group relative p-3 rounded-2xl border transition-all cursor-pointer flex items-center gap-3 ${
                      isSelected 
                        ? 'bg-white border-indigo-500 ring-4 ring-indigo-50 shadow-lg translate-x-1' 
                        : 'bg-white/80 backdrop-blur-md border-slate-100 hover:border-indigo-200 hover:shadow-md'
                    }`}
                    onClick={() => {
                      setEditingClass(c);
                      setStudentInput(c.students.map(s => s.name).join('\n'));
                      setIsManualEntry(c.students.length > 0);
                    }}
                  >
                    <div className="relative shrink-0">
                      <div className="w-11 h-11 rounded-full bg-[#E0F2FE] flex items-center justify-center border-2 border-white shadow-sm overflow-hidden">
                        <div className="w-8 h-8 bg-[#FACC15] rounded-lg flex items-center justify-center text-slate-800 shadow-inner">
                          <Bot size={18} strokeWidth={2.5} />
                        </div>
                      </div>
                      {isSelected && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-indigo-600 text-white rounded-full flex items-center justify-center shadow-lg border-2 border-white z-20">
                          <Check size={10} strokeWidth={4} />
                        </div>
                      )}
                    </div>
                    
                    <div className="flex-1 min-w-0">
                      <p className="text-[8px] font-black text-indigo-500 uppercase tracking-widest leading-none mb-1">
                        LỚP HỌC
                      </p>
                      {renamingId === c.id ? (
                        <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                          <input
                            autoFocus
                            type="text"
                            value={renamingValue}
                            onChange={(e) => setRenamingValue(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') saveClassName(e, c.id);
                              if (e.key === 'Escape') setRenamingId(null);
                            }}
                            className="w-full bg-slate-50 border border-indigo-200 rounded-lg px-2 py-1 text-sm font-black text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20"
                          />
                          <button
                            onClick={(e) => saveClassName(e, c.id)}
                            className="p-1 text-emerald-500 hover:bg-emerald-50 rounded-md transition-colors"
                          >
                            <Check size={14} strokeWidth={3} />
                          </button>
                        </div>
                      ) : (
                        <h4 className="font-black text-slate-800 text-lg leading-none truncate">{c.name}</h4>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <div className="text-right hidden xl:block">
                        <p className="text-[8px] font-black text-slate-300 uppercase tracking-widest leading-none">
                          {c.students.length} HS
                        </p>
                      </div>
                      <ChevronDown size={16} className={`text-slate-400 transition-transform duration-300 ${isSelected ? 'rotate-180 text-indigo-500' : ''}`} />
                    </div>

                    <div className="absolute -top-1.5 -right-1.5 opacity-0 group-hover:opacity-100 flex gap-1 transition-all z-30">
                      <button
                        onClick={(e) => startRenaming(e, c)}
                        className="bg-white text-slate-300 hover:text-indigo-500 p-1.5 rounded-full shadow-md border border-slate-100 transition-all"
                        title="Sửa tên lớp"
                      >
                        <Pencil size={12} />
                      </button>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          deleteClass(c.id);
                        }}
                        className="bg-white text-slate-300 hover:text-red-500 p-1.5 rounded-full shadow-md border border-slate-100 transition-all"
                        title="Xóa lớp"
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-7">
          {editingClass ? (
            <div className="bg-white/90 backdrop-blur-xl p-6 md:p-8 rounded-[2.5rem] border border-white shadow-2xl shadow-slate-200/50 space-y-6">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-emerald-100 text-emerald-600 rounded-xl flex items-center justify-center">
                    <FileSpreadsheet size={20} />
                  </div>
                  <div className="relative group/select">
                    <button className="flex items-center gap-2 text-xl font-black text-slate-800 hover:text-indigo-600 transition-colors">
                      Lớp {editingClass.name}
                      <Plus size={14} className="rotate-45" />
                    </button>
                    <div className="absolute top-full left-0 mt-2 w-48 bg-white rounded-2xl shadow-2xl border border-slate-100 py-2 opacity-0 invisible group-hover/select:opacity-100 group-hover/select:visible transition-all z-50">
                      <p className="px-4 py-1 text-[9px] font-black text-slate-300 uppercase tracking-widest">Chuyển lớp nhanh</p>
                      {classes.map(c => (
                        <button
                          key={c.id}
                          onClick={() => {
                            setEditingClass(c);
                            setStudentInput(c.students.map(s => s.name).join('\n'));
                            setIsManualEntry(c.students.length > 0);
                          }}
                          className={`w-full text-left px-4 py-2 text-xs font-black hover:bg-slate-50 transition-colors ${
                            editingClass.id === c.id ? 'text-indigo-600 bg-indigo-50/50' : 'text-slate-600'
                          }`}
                        >
                          {c.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>
                <div className="flex gap-2 w-full sm:w-auto">
                  <input
                    type="file"
                    ref={fileInputRef}
                    onChange={onFileChange}
                    accept=".txt,.csv,.pdf,.xlsx,.xls,.docx,image/*"
                    className="hidden"
                  />
                  <button
                    onClick={handlePasteFromClipboard}
                    className="flex-1 sm:flex-none px-4 py-2 bg-indigo-50 text-indigo-600 rounded-xl font-black text-[10px] uppercase tracking-widest flex items-center justify-center gap-2 hover:bg-indigo-100 transition-all"
                  >
                    <ClipboardPaste size={14} /> Dán nhanh
                  </button>
                </div>
              </div>

              <div 
                className="relative group"
                onDrop={handleDrop}
                onDragOver={handleDragOver}
              >
                {!isManualEntry && !studentInput && !isExtracting ? (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div 
                      onClick={() => fileInputRef.current?.click()}
                      className="h-72 rounded-[2rem] bg-indigo-50/30 border-2 border-dashed border-indigo-200 flex flex-col items-center justify-center cursor-pointer hover:bg-indigo-50 hover:border-indigo-400 transition-all group/dropzone"
                    >
                      <div className="w-16 h-16 bg-indigo-50 rounded-full flex items-center justify-center mb-4 shadow-sm group-hover/dropzone:scale-110 transition-transform">
                        <Upload size={28} className="text-indigo-600" />
                      </div>
                      <h4 className="text-lg font-black text-slate-800 mb-1">Tải tệp lên</h4>
                      <p className="text-[9px] font-black text-indigo-500 uppercase tracking-widest text-center px-4">
                        EXCEL, WORD, ẢNH, PDF, TXT
                      </p>
                    </div>
                    <div 
                      onClick={() => setIsManualEntry(true)}
                      className="h-72 rounded-[2rem] bg-purple-50/30 border-2 border-dashed border-purple-200 flex flex-col items-center justify-center cursor-pointer hover:bg-purple-50 hover:border-purple-400 transition-all group/manual"
                    >
                      <div className="w-16 h-16 bg-purple-50 rounded-full flex items-center justify-center mb-4 shadow-sm group-hover/manual:scale-110 transition-transform">
                        <Type size={28} className="text-purple-600" />
                      </div>
                      <h4 className="text-lg font-black text-slate-800 mb-1">Nhập thủ công</h4>
                      <p className="text-[9px] font-black text-purple-500 uppercase tracking-widest text-center px-4">
                        GÕ HOẶC DÁN TÊN TRỰC TIẾP
                      </p>
                    </div>
                  </div>
                ) : (
                  <>
                    <textarea
                      value={studentInput}
                      onChange={(e) => setStudentInput(e.target.value)}
                      onPaste={handlePaste}
                      className="w-full h-72 p-6 rounded-[2rem] bg-slate-50/50 border border-slate-100 focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none font-bold text-slate-700 leading-relaxed text-sm custom-scrollbar transition-all group-hover:bg-white"
                      placeholder="Nguyễn Văn A&#10;Trần Thị B&#10;..."
                    />
                    {isExtracting && (
                      <div className="absolute inset-0 bg-white/80 backdrop-blur-sm rounded-[2rem] flex flex-col items-center justify-center z-40">
                        <Loader2 size={40} className="text-indigo-600 animate-spin mb-4" />
                        <p className="text-sm font-black text-slate-800 uppercase tracking-widest">Đang trích xuất dữ liệu...</p>
                      </div>
                    )}
                    <div className="absolute top-4 right-6 flex gap-2">
                       <button 
                        onClick={() => {
                          setStudentInput('');
                          setIsManualEntry(false);
                        }}
                        className="p-2 bg-white/80 backdrop-blur-md text-slate-400 hover:text-red-500 rounded-xl border border-slate-100 shadow-sm transition-all"
                        title="Xóa tất cả"
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                    <div className="absolute bottom-4 right-6 text-[10px] font-black text-slate-300 uppercase tracking-widest pointer-events-none">
                      {studentInput.split('\n').filter(n => n.trim()).length} học sinh
                    </div>
                    <div className="absolute inset-0 pointer-events-none border-2 border-dashed border-transparent group-hover:border-indigo-200 rounded-[2rem] transition-all" />
                  </>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-2">
                <button
                  onClick={() => {
                    setEditingClass(null);
                    setIsManualEntry(false);
                  }}
                  className="px-6 py-3 rounded-xl font-black text-xs uppercase tracking-widest text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-all"
                >
                  Hủy bỏ
                </button>
                <button
                  onClick={saveStudents}
                  className="bg-slate-900 text-white px-8 py-3 rounded-xl font-black text-xs uppercase tracking-widest flex items-center gap-2 hover:bg-black shadow-xl transition-all hover:scale-105 active:scale-95"
                >
                  <Save size={18} /> Lưu danh sách
                </button>
              </div>
            </div>
          ) : (
            <div className="bg-white/40 backdrop-blur-md p-12 rounded-[2.5rem] border border-dashed border-slate-200 text-center h-full min-h-[400px] flex flex-col items-center justify-center">
              <div className="w-20 h-20 bg-white rounded-3xl shadow-xl shadow-slate-200/50 flex items-center justify-center mb-6 rotate-3">
                <Users size={32} className="text-indigo-200" />
              </div>
              <h4 className="font-black text-slate-800 text-xl">Chưa chọn lớp học</h4>
              <p className="text-slate-400 text-sm mt-2 max-w-[240px] font-medium leading-relaxed">
                Hãy chọn một lớp từ danh sách bên trái để xem và chỉnh sửa danh sách học sinh.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
