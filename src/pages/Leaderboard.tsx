import React, { useState } from 'react';
import { Trophy, Medal, Users, Star, Search, Zap, Shield, Target, Flame, Crown, Award, ChevronDown, Download } from 'lucide-react';
import { ClassData, Student } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import * as XLSX from 'xlsx';

interface LeaderboardProps {
  classes: ClassData[];
}

const getBadge = (score: number) => {
  if (score >= 200) return { icon: <Crown size={14} />, label: 'Huyền thoại', color: 'bg-indigo-600', text: 'text-indigo-600', border: 'border-indigo-100' };
  if (score >= 150) return { icon: <Zap size={14} />, label: 'Siêu sao', color: 'bg-amber-600', text: 'text-amber-600', border: 'border-amber-100' };
  if (score >= 100) return { icon: <Shield size={14} />, label: 'Chiến binh', color: 'bg-slate-600', text: 'text-slate-600', border: 'border-slate-100' };
  if (score >= 50) return { icon: <Target size={14} />, label: 'Nỗ lực', color: 'bg-teal-600', text: 'text-teal-600', border: 'border-teal-100' };
  return { icon: <Award size={14} />, label: 'Tân binh', color: 'bg-stone-400', text: 'text-stone-400', border: 'border-stone-100' };
};

export const Leaderboard: React.FC<LeaderboardProps> = ({ classes }) => {
  const [selectedClassId, setSelectedClassId] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [showHallOfFame, setShowHallOfFame] = useState(false);

  // Aggregate students by name across all classes
  const aggregatedStudents = React.useMemo(() => {
    const map = new Map<string, Student>();
    classes.forEach(c => {
      c.students.forEach(s => {
        if (map.has(s.name)) {
          const existing = map.get(s.name)!;
          existing.score += s.score;
        } else {
          map.set(s.name, { ...s });
        }
      });
    });
    return Array.from(map.values());
  }, [classes]);

  const displayStudents = selectedClassId === 'all'
    ? aggregatedStudents
    : classes.find(c => c.id === selectedClassId)?.students || [];
  
  const sortedStudents = [...displayStudents]
    .filter(s => s.name.toLowerCase().includes(searchTerm.toLowerCase()))
    .sort((a, b) => b.score - a.score);

  const exportToExcel = () => {
    const className = selectedClassId === 'all' ? 'Tất cả lớp' : classes.find(c => c.id === selectedClassId)?.name || 'Lớp học';
    const data = sortedStudents.map((s, index) => ({
      'Thứ hạng': index + 1,
      'Học sinh': s.name,
      'Danh hiệu': getBadge(s.score).label,
      'Điểm tích lũy': s.score
    }));

    const ws = XLSX.utils.json_to_sheet(data);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Leaderboard");
    XLSX.writeFile(wb, `Bang_Vinh_Danh_${className.replace(/\s+/g, '_')}.xlsx`);
  };

  return (
    <div className="space-y-8">
      <header className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
        <div>
          <h2 className="text-4xl font-black text-slate-900 tracking-tight flex items-center gap-4">
            <div className="w-12 h-12 bg-amber-500 text-white rounded-2xl flex items-center justify-center shadow-lg shadow-amber-200/50">
              <Trophy size={28} strokeWidth={2.5} />
            </div>
            Bảng vinh danh
          </h2>
          <p className="text-slate-500 mt-1 font-medium">Tôn vinh những nỗ lực và thành tích xuất sắc.</p>
        </div>
        
        <div className="flex bg-white/90 backdrop-blur-md p-2 rounded-2xl border border-slate-200 shadow-xl shadow-slate-200/20 gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-56">
            <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" size={16} />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm tên học sinh..."
              className="w-full pl-11 pr-4 py-2 bg-transparent font-bold text-slate-700 text-sm outline-none placeholder:text-slate-300"
            />
          </div>
          <select
            value={selectedClassId}
            onChange={(e) => setSelectedClassId(e.target.value)}
            className="px-4 py-2 bg-slate-50 rounded-xl outline-none font-black text-slate-600 text-xs cursor-pointer hover:bg-slate-100 transition-all border border-slate-100"
          >
            <option value="all">Tất cả lớp học</option>
            {classes.map(c => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>
          
          {sortedStudents.length > 0 && (
            <button
              onClick={exportToExcel}
              className="flex items-center gap-2 px-4 py-2 bg-emerald-500 hover:bg-emerald-600 text-white rounded-xl font-black text-xs transition-all shadow-lg shadow-emerald-200/50"
              title="Xuất Excel"
            >
              <Download size={16} />
              <span className="hidden sm:inline">Xuất Excel</span>
            </button>
          )}
        </div>
      </header>

      {sortedStudents.length > 0 ? (
        <div className="space-y-8">
          {/* Compact Horizontal Hall of Fame */}
          <section className="bg-white rounded-[2.5rem] border border-slate-100 shadow-2xl shadow-slate-200/40 overflow-hidden relative transition-all duration-500">
            <div className="absolute top-0 right-0 w-64 h-64 bg-amber-500/5 blur-[100px] rounded-full -z-10" />
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-indigo-500/5 blur-[100px] rounded-full -z-10" />
            
            <button 
              onClick={() => setShowHallOfFame(!showHallOfFame)}
              className="w-full flex items-center justify-between p-6 hover:bg-slate-50/50 transition-colors text-left outline-none group"
            >
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 ${showHallOfFame ? 'bg-amber-500 text-white' : 'bg-amber-50 text-amber-600'} rounded-2xl flex items-center justify-center border border-amber-100 shadow-sm transition-all duration-300 group-hover:scale-110`}>
                  <Star size={24} fill={showHallOfFame ? "white" : "currentColor"} />
                </div>
                <div>
                  <h3 className="text-xl font-black text-slate-800 tracking-tight">Gương mặt tiêu biểu</h3>
                  <p className="text-xs font-medium text-slate-400 mt-0.5">Vinh danh 10 học sinh tiêu biểu</p>
                </div>
              </div>
              <div className={`w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center text-slate-400 transition-all duration-300 ${showHallOfFame ? 'rotate-180 bg-amber-100 text-amber-600' : 'group-hover:bg-slate-200'}`}>
                <ChevronDown size={20} />
              </div>
            </button>
            
            <AnimatePresence>
              {showHallOfFame && (
                <motion.div 
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.4, ease: "circOut" }}
                  className="overflow-hidden"
                >
                  <div className="px-6 pb-8 pt-2">
                    <div className="space-y-3 max-w-2xl mx-auto">
                      {sortedStudents.slice(0, 10).map((student, index) => {
                        const isTop3 = index < 3;
                        const rankConfigs = [
                          { 
                            bg: 'bg-gradient-to-r from-amber-50 to-orange-50 border-amber-200 text-amber-900', 
                            icon: <Crown size={16} className="text-amber-600" fill="currentColor" />,
                            label: 'Quán quân'
                          },
                          { 
                            bg: 'bg-gradient-to-r from-slate-50 to-blue-50 border-slate-200 text-slate-800', 
                            icon: <Medal size={16} className="text-slate-500" fill="currentColor" />,
                            label: 'Á quân'
                          },
                          { 
                            bg: 'bg-gradient-to-r from-orange-50 to-stone-50 border-orange-200 text-orange-900', 
                            icon: <Zap size={16} className="text-orange-600" fill="currentColor" />,
                            label: 'Hạng ba'
                          },
                        ];

                        return (
                          <motion.div
                            key={student.id}
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: index * 0.05 }}
                            className={`
                              flex items-center justify-between p-4 rounded-2xl border shadow-sm
                              ${isTop3 ? rankConfigs[index].bg : 'bg-white border-slate-100 text-slate-700 hover:border-indigo-200'}
                              transition-all hover:shadow-md cursor-default group
                            `}
                          >
                            <div className="flex items-center gap-4">
                              <div className={`
                                w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm
                                ${isTop3 ? 'bg-white/80' : 'bg-slate-50 text-slate-300'}
                              `}>
                                {isTop3 ? rankConfigs[index].icon : `#${index + 1}`}
                              </div>
                              <div className="flex flex-col">
                                <span className="font-black text-base tracking-tight">{student.name}</span>
                                {isTop3 && (
                                  <span className="text-[9px] font-black uppercase tracking-widest opacity-60">{rankConfigs[index].label}</span>
                                )}
                              </div>
                            </div>
                            
                            <div className={`
                              px-4 py-2 rounded-xl font-black text-sm
                              ${isTop3 ? 'bg-white/60 text-slate-900' : 'bg-indigo-50 text-indigo-600'}
                            `}>
                              {student.score}đ
                            </div>
                          </motion.div>
                        );
                      })}
                    </div>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </section>

          {/* Detailed Table (More Compact) */}
          <div className="bg-white rounded-[2.5rem] shadow-2xl shadow-slate-200/30 border border-slate-100 overflow-hidden">
            <div className="p-8 border-b border-slate-50 flex justify-between items-center bg-slate-50/30">
              <h3 className="text-xl font-black text-slate-800 flex items-center gap-3">
                <div className="w-9 h-9 bg-indigo-50 text-indigo-600 rounded-xl flex items-center justify-center shadow-sm">
                  <Users size={18} />
                </div>
                Chi tiết xếp hạng
              </h3>
              <div className="px-4 py-2 bg-white text-slate-400 rounded-xl text-[10px] font-black uppercase tracking-widest border border-slate-100 shadow-sm">
                Tổng số: {sortedStudents.length} học sinh
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead>
                  <tr className="bg-slate-50/50">
                    <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest w-24">Thứ hạng</th>
                    <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Học sinh</th>
                    <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Danh hiệu</th>
                    <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Điểm tích lũy</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {sortedStudents.map((student, index) => {
                    const badge = getBadge(student.score);
                    const isTop3 = index < 3;
                    return (
                      <motion.tr 
                        key={student.id} 
                        initial={{ opacity: 0 }}
                        whileInView={{ opacity: 1 }}
                        viewport={{ once: true }}
                        className="hover:bg-slate-50/50 transition-all group"
                      >
                        <td className="px-10 py-5">
                          <div className={`
                            w-10 h-10 rounded-xl flex items-center justify-center font-black text-sm
                            ${index === 0 ? 'bg-amber-100 text-amber-700' : 
                              index === 1 ? 'bg-slate-100 text-slate-600' : 
                              index === 2 ? 'bg-orange-100 text-orange-700' : 
                              'text-slate-300'}
                          `}>
                            #{index + 1}
                          </div>
                        </td>
                        <td className="px-10 py-5">
                          <p className="font-black text-slate-700 text-base group-hover:text-indigo-600 transition-colors">{student.name}</p>
                        </td>
                        <td className="px-10 py-5">
                          <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl border ${badge.text} ${badge.color.replace('bg-', 'bg-opacity-10 border-')} font-black text-[10px] uppercase tracking-widest shadow-sm`}>
                            {badge.icon}
                            {badge.label}
                          </div>
                        </td>
                        <td className="px-10 py-5 text-right">
                          <div className="flex items-center justify-end gap-3">
                            <span className={`font-black text-xl ${isTop3 ? 'text-slate-900' : 'text-indigo-600'}`}>{student.score}</span>
                            <div className="w-24 h-2 bg-slate-100 rounded-full overflow-hidden hidden sm:block">
                              <motion.div 
                                initial={{ width: 0 }}
                                whileInView={{ width: `${Math.min((student.score / 200) * 100, 100)}%` }}
                                transition={{ duration: 1, ease: "easeOut" }}
                                className={`h-full rounded-full ${isTop3 ? 'bg-amber-500' : 'bg-indigo-500'}`}
                              />
                            </div>
                          </div>
                        </td>
                      </motion.tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        <div className="bg-white/40 backdrop-blur-md p-24 rounded-[4rem] border border-dashed border-slate-300 text-center flex flex-col items-center">
          <div className="w-24 h-24 bg-slate-100 rounded-full flex items-center justify-center mb-8">
            <Users size={48} className="text-slate-300" />
          </div>
          <h3 className="text-2xl font-black text-slate-800">Chưa có dữ liệu điểm</h3>
          <p className="text-slate-500 mt-3 text-lg max-w-md">Hãy bắt đầu trò chơi để ghi nhận điểm số cho học sinh và vinh danh những người xuất sắc nhất.</p>
        </div>
      )}
    </div>
  );
};
