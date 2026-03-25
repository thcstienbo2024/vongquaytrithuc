import React from 'react';
import { LayoutDashboard, Users, BookOpen, PlayCircle, Trophy, Sparkles } from 'lucide-react';
import { motion } from 'motion/react';
import { VirtualAssistant } from './VirtualAssistant';

interface LayoutProps {
  children: React.ReactNode;
  activeTab: string;
  setActiveTab: (tab: string) => void;
}

export const Layout: React.FC<LayoutProps> = ({ children, activeTab, setActiveTab }) => {
  const menuItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard },
    { id: 'classes', label: 'Quản lý lớp', icon: Users },
    { id: 'questions', label: 'Tạo câu hỏi', icon: BookOpen },
    { id: 'game', label: 'Trò chơi', icon: PlayCircle },
    { id: 'leaderboard', label: 'Bảng điểm', icon: Trophy },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row relative overflow-hidden">
      {/* Background Mesh */}
      <div className="bg-mesh">
        <div className="bg-shape w-[500px] h-[500px] bg-indigo-200 top-[-100px] left-[-100px]" />
        <div className="bg-shape w-[400px] h-[400px] bg-pink-100 bottom-[-50px] right-[-50px] animation-delay-2000" />
        <div className="bg-shape w-[300px] h-[300px] bg-emerald-100 top-[20%] right-[10%] animation-delay-4000" />
      </div>

      {/* Sidebar */}
      {activeTab !== 'game' && (
        <aside className="w-full md:w-72 bg-gradient-to-b from-white/95 to-indigo-50/30 backdrop-blur-xl border-r border-white/50 p-8 flex flex-col z-10">
          <div className="flex items-center gap-4 mb-12 px-2">
            <div className="w-12 h-12 bg-gradient-to-br from-indigo-500 to-purple-600 rounded-2xl flex items-center justify-center text-white shadow-xl shadow-indigo-200/50 rotate-3">
              <Sparkles size={24} />
            </div>
            <div>
              <h1 className="text-2xl font-black text-slate-800 tracking-tight leading-none">AI EDU</h1>
              <p className="text-[10px] font-bold text-indigo-500 uppercase tracking-widest mt-1">Smart Teaching</p>
            </div>
          </div>

          <nav className="flex-1 space-y-2">
            {menuItems.map((item) => (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-4 px-5 py-4 rounded-[1.25rem] transition-all duration-300 group ${
                  activeTab === item.id
                    ? 'bg-white text-indigo-600 font-bold shadow-xl shadow-indigo-100/50 scale-[1.02] border border-indigo-50'
                    : 'text-slate-500 hover:bg-white/60 hover:text-slate-800'
                }`}
              >
                <item.icon size={22} className={`transition-transform duration-300 ${activeTab === item.id ? 'scale-110' : 'group-hover:scale-110'}`} />
                <span className="text-sm">{item.label}</span>
              </button>
            ))}
          </nav>

          <div className="mt-auto pt-8 border-t border-slate-200/50">
            <div className="flex items-center gap-3 p-2">
              <div className="w-10 h-10 rounded-full bg-slate-200 border-2 border-white shadow-sm overflow-hidden">
                <img src="https://api.dicebear.com/7.x/avataaars/svg?seed=Teacher" alt="Avatar" />
              </div>
              <div className="flex flex-col">
                <span className="text-sm font-bold text-slate-800">Thầy/Cô Giáo</span>
                <span className="text-[10px] text-slate-400">Giáo viên sáng tạo</span>
              </div>
            </div>
          </div>
        </aside>
      )}

      {/* Main Content */}
      <main className={`flex-1 p-2 md:p-12 overflow-y-auto z-10 ${activeTab === 'game' ? 'md:p-2' : ''}`}>
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, ease: "easeOut" }}
          className={activeTab === 'game' ? "max-w-[100%] mx-auto" : "max-w-6xl mx-auto"}
        >
          {children}
        </motion.div>
      </main>

      <VirtualAssistant />
    </div>
  );
};
