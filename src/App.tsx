import { useState, useEffect } from 'react';
import { ShieldCheck, Menu, MessageSquare, FileText } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import './App.css';
import { ChatInterface } from './components/ChatInterface';
import { DocumentWorkspace } from './components/DocumentWorkspace';
import { OnboardingGuide } from './components/OnboardingGuide';
import { Sidebar } from './components/Sidebar';

function App() {
  const { t, i18n } = useTranslation();
  const [token, setToken] = useState<string | null>(localStorage.getItem('access_token'));
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const [activeSessionId, setActiveSessionId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<'chat' | 'documents'>('chat');

  useEffect(() => {
    // Handle Google OAuth redirect — token arrives as ?token=xxx
    const params = new URLSearchParams(window.location.search);
    const urlToken = params.get('token');
    if (urlToken) {
      localStorage.setItem('access_token', urlToken);
      setToken(urlToken);
      window.history.replaceState({}, document.title, '/');
    }
  }, []);

  const toggleLanguage = () => {
    const newLang = i18n.language === 'en' ? 'ar' : 'en';
    i18n.changeLanguage(newLang);
    document.dir = newLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.dir = newLang === 'ar' ? 'rtl' : 'ltr';
    document.documentElement.lang = newLang;
  };

  const handleLogin = () => {
    window.location.href = 'http://localhost:3000/auth/google';
  };

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    setToken(null);
    setActiveSessionId(null);
  };

  const handleNewChat = () => {
    setActiveSessionId(null);
    setIsSidebarOpen(false);
  };

  // ── Not Logged In ─────────────────────────────────────────────────────────
  if (!token) {
    return (
      <div className="min-h-screen w-full bg-navy-950 flex flex-col items-center justify-center p-4 relative overflow-hidden">
        <div className="absolute inset-0 bg-mesh-gradient opacity-60"></div>

        <div className="relative glass-panel p-10 rounded-3xl text-center max-w-md w-full">
          <div className="w-20 h-20 bg-gradient-to-tr from-navy-800 to-navy-900 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-white/10">
            <ShieldCheck size={40} className="text-amber-500" />
          </div>

          <h1 className="text-4xl font-extrabold mb-3 text-white tracking-tight">
            {t('welcome', 'UAE Legal AI')}
          </h1>
          <p className="text-slate-400 mb-10 text-lg font-light leading-relaxed">
            The Premier AI Legal Assistant for UAE Regulations, Labor Law, and Compliance.
          </p>

          <button
            onClick={handleLogin}
            className="w-full group flex items-center justify-center gap-3 px-6 py-4 bg-white/10 hover:bg-white/20 border border-white/10 rounded-xl transition-all duration-300 backdrop-blur-md"
          >
            <img src="https://www.google.com/favicon.ico" alt="Google" className="w-5 h-5 opacity-80" />
            <span className="text-white font-semibold tracking-wide">Continue with Google</span>
          </button>

          <div className="mt-8 text-xs text-slate-500 uppercase tracking-widest">
            Secure · Confidential · Precise
          </div>
        </div>
      </div>
    );
  }

  // ── Logged In ──────────────────────────────────────────────────────────────
  return (
    <div className="flex h-screen bg-navy-950 overflow-hidden relative font-sans">
      <div className="absolute inset-0 bg-mesh-gradient opacity-40 pointer-events-none"></div>

      <Sidebar
        isOpen={isSidebarOpen}
        toggleSidebar={() => setIsSidebarOpen(!isSidebarOpen)}
        activeSessionId={activeSessionId}
        onSelectSession={(id) => {
          setActiveSessionId(id);
          setIsSidebarOpen(false);
        }}
        onNewChat={handleNewChat}
        handleLogout={handleLogout}
        toggleLanguage={toggleLanguage}
      />

      <div className="flex-1 flex flex-col h-full relative z-10">
        {/* Mobile header */}
        <div className="lg:hidden flex items-center p-4 border-b border-white/5 bg-navy-950/80 backdrop-blur-md">
          <button
            onClick={() => setIsSidebarOpen(true)}
            className="p-2 -ml-2 text-slate-300"
          >
            <Menu size={24} />
          </button>
          <span className="ml-3 font-bold text-lg text-white tracking-tight">UAE Legal AI</span>
          <div className="ml-auto flex items-center gap-1 bg-white/5 rounded-xl p-1">
            <button
              onClick={() => setActiveView('chat')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeView === 'chat' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <MessageSquare size={13} />
              Chat
            </button>
            <button
              onClick={() => setActiveView('documents')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-all ${
                activeView === 'documents' ? 'bg-amber-600 text-white' : 'text-slate-400 hover:text-white'
              }`}
            >
              <FileText size={13} />
              Docs
            </button>
          </div>
        </div>

        {/* Desktop tab bar */}
        <div className="hidden lg:flex items-center gap-1 px-4 pt-3 border-b border-white/5 bg-navy-950/60 backdrop-blur-sm">
          <button
            onClick={() => setActiveView('chat')}
            className={`flex items-center gap-2 px-4 py-2 rounded-t-xl text-sm font-medium transition-all border-b-2 ${
              activeView === 'chat'
                ? 'text-amber-400 border-amber-500 bg-white/5'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            <MessageSquare size={15} />
            Chat
          </button>
          <button
            onClick={() => setActiveView('documents')}
            className={`flex items-center gap-2 px-4 py-2 rounded-t-xl text-sm font-medium transition-all border-b-2 ${
              activeView === 'documents'
                ? 'text-amber-400 border-amber-500 bg-white/5'
                : 'text-slate-400 border-transparent hover:text-white'
            }`}
          >
            <FileText size={15} />
            Documents
          </button>
        </div>

        <main className="flex-1 overflow-hidden relative">
          {activeView === 'chat' ? (
            <ChatInterface
              sessionId={activeSessionId}
              onSessionCreated={setActiveSessionId}
            />
          ) : (
            <DocumentWorkspace />
          )}
        </main>
      </div>

      <OnboardingGuide />
    </div>
  );
}

export default App;
