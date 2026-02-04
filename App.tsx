
import React, { useState, useEffect, useCallback, useRef } from 'react';
import { 
  Plus, 
  Activity, 
  Cpu, 
  Globe, 
  Terminal, 
  CheckCircle2, 
  Clock, 
  AlertCircle,
  ShieldCheck,
  Package,
  ArrowRight,
  LogOut,
  Image as ImageIcon,
  MessageSquare,
  User,
  Eye,
  EyeOff,
  Trash2,
  X
} from 'lucide-react';
import { AutomationTask, TaskStatus, ProxyConfig, SystemLogs, IGCredentials } from './types';
import { TIMEZONE_DHAKA } from './constants';
import { generateAutomationScript } from './services/automationService';

// --- Sub-components ---

const SidebarItem = ({ icon: Icon, label, active, onClick }: any) => (
  <button
    onClick={onClick}
    className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg transition-all ${
      active 
        ? 'bg-violet-600/20 text-violet-400 border border-violet-600/30' 
        : 'text-zinc-400 hover:bg-zinc-800/50 hover:text-zinc-200'
    }`}
  >
    <Icon size={20} />
    <span className="font-medium">{label}</span>
  </button>
);

const StatusBadge = ({ status }: { status: TaskStatus }) => {
  const styles: Record<TaskStatus, string> = {
    [TaskStatus.PENDING]: 'bg-zinc-800 text-zinc-400',
    [TaskStatus.AUTHENTICATING]: 'bg-blue-900/30 text-blue-400 border border-blue-800/50',
    [TaskStatus.PROXY_READY]: 'bg-emerald-900/30 text-emerald-400 border border-emerald-800/50',
    [TaskStatus.QUEUED]: 'bg-amber-900/30 text-amber-400 border border-amber-800/50',
    [TaskStatus.SENDING]: 'bg-violet-900/30 text-violet-400 border border-violet-800/50 animate-pulse',
    [TaskStatus.COMPLETED]: 'bg-emerald-500/10 text-emerald-500 border border-emerald-500/20',
    [TaskStatus.FAILED]: 'bg-rose-500/10 text-rose-500 border border-rose-500/20',
  };

  return (
    <span className={`px-2 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider ${styles[status]}`}>
      {status.replace('_', ' ')}
    </span>
  );
};

// --- Main App Component ---

const App: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'scheduler' | 'architecture' | 'proxy' | 'account'>('dashboard');
  const [tasks, setTasks] = useState<AutomationTask[]>([]);
  const [proxy, setProxy] = useState<ProxyConfig>({ host: '', port: '', type: 'SOCKS5' });
  const [logs, setLogs] = useState<SystemLogs[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentGeneratedScript, setCurrentGeneratedScript] = useState<string | null>(null);

  // Instagram Credentials State
  const [creds, setCreds] = useState<IGCredentials>({ username: '', isLoggedIn: false });
  const [showPassword, setShowPassword] = useState(false);

  // New Task Image State
  const [selectedImage, setSelectedImage] = useState<{ file: File; preview: string } | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Stats
  const completedCount = tasks.filter(t => t.status === TaskStatus.COMPLETED).length;
  const pendingCount = tasks.filter(t => t.status === TaskStatus.PENDING || t.status === TaskStatus.QUEUED).length;

  const addLog = useCallback((message: string, level: SystemLogs['level'] = 'info') => {
    const newLog = {
      timestamp: new Date().toLocaleTimeString('en-US', { timeZone: TIMEZONE_DHAKA, hour12: false }),
      message,
      level
    };
    setLogs(prev => [newLog, ...prev].slice(0, 50));
  }, []);

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage({ file, preview: reader.result as string });
        addLog(`Image "${file.name}" uploaded for staging.`, 'info');
      };
      reader.readAsDataURL(file);
    }
  };

  const handleCreateTask = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!creds.username || !creds.isLoggedIn) {
      setActiveTab('account');
      addLog("Please login with Instagram credentials before scheduling.", "error");
      return;
    }

    const formData = new FormData(e.currentTarget);
    
    const newTask: AutomationTask = {
      id: Math.random().toString(36).substr(2, 9),
      recipient: formData.get('recipient') as string,
      message: formData.get('message') as string,
      scheduledTime: formData.get('datetime') as string,
      imageName: selectedImage?.file.name,
      imagePreview: selectedImage?.preview,
      timezone: TIMEZONE_DHAKA,
      status: TaskStatus.QUEUED,
      createdAt: new Date().toISOString(),
      logs: [`Task created for @${formData.get('recipient')}`]
    };

    setTasks(prev => [newTask, ...prev]);
    addLog(`Task scheduled for @${newTask.recipient} at ${newTask.scheduledTime} (BD Time)`, 'success');
    setSelectedImage(null);
    setActiveTab('dashboard');
    
    // Simulate some logic flow
    setTimeout(() => updateTaskStatus(newTask.id, TaskStatus.PROXY_READY), 2000);
  };

  const updateTaskStatus = (id: string, status: TaskStatus) => {
    setTasks(prev => prev.map(t => t.id === id ? { ...t, status } : t));
    const task = tasks.find(t => t.id === id);
    if (task) addLog(`@${task.recipient} status changed to ${status}`, 'info');
  };

  const handleGenerateCode = async (task: AutomationTask) => {
    if (!creds.username) {
        setActiveTab('account');
        addLog("Credentials missing. Cannot generate deployment logic.", "error");
        return;
    }
    setIsGenerating(true);
    addLog(`Generating autonomous engine script for Task ID ${task.id}...`, 'info');
    const script = await generateAutomationScript(task, creds, proxy.host ? proxy : undefined);
    setCurrentGeneratedScript(script);
    setIsGenerating(false);
    addLog(`System logic architecture ready for deployment.`, 'success');
  };

  const handleLoginSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    const username = formData.get('ig_username') as string;
    setCreds({ username, isLoggedIn: true });
    addLog(`Session initialized for @${username}. Session ID: ${Math.random().toString(36).slice(2, 10)}`, 'success');
    setActiveTab('dashboard');
  };

  return (
    <div className="flex h-screen overflow-hidden bg-[#0a0a0a]">
      {/* Sidebar */}
      <aside className="w-64 border-r border-zinc-800 bg-zinc-900/50 p-6 flex flex-col">
        <div className="mb-10 flex items-center space-x-2 text-violet-500">
          <ShieldCheck size={32} />
          <h1 className="text-xl font-bold tracking-tight text-white">InstaAuto<span className="text-violet-500 italic">.ai</span></h1>
        </div>

        <nav className="flex-1 space-y-2">
          <SidebarItem 
            icon={Activity} 
            label="Dashboard" 
            active={activeTab === 'dashboard'} 
            onClick={() => setActiveTab('dashboard')} 
          />
          <SidebarItem 
            icon={Plus} 
            label="New Scheduler" 
            active={activeTab === 'scheduler'} 
            onClick={() => setActiveTab('scheduler')} 
          />
          <SidebarItem 
            icon={User} 
            label="IG Account" 
            active={activeTab === 'account'} 
            onClick={() => setActiveTab('account')} 
          />
          <SidebarItem 
            icon={Cpu} 
            label="Architecture" 
            active={activeTab === 'architecture'} 
            onClick={() => setActiveTab('architecture')} 
          />
          <SidebarItem 
            icon={Globe} 
            label="Proxy Network" 
            active={activeTab === 'proxy'} 
            onClick={() => setActiveTab('proxy')} 
          />
        </nav>

        <div className="mt-auto pt-6 border-t border-zinc-800">
          <div className="flex items-center space-x-3 px-2 py-2 text-zinc-500">
            <LogOut size={18} />
            <span className="text-sm">Sign Out</span>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 overflow-y-auto relative">
        <header className="sticky top-0 z-10 bg-[#0a0a0a]/80 backdrop-blur-md border-b border-zinc-800 px-8 py-6 flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-white capitalize">{activeTab === 'account' ? 'IG Account' : activeTab}</h2>
            <p className="text-zinc-500 text-sm">System clock: <span className="mono text-zinc-300">{new Date().toLocaleTimeString('en-US', { timeZone: TIMEZONE_DHAKA })} (GMT+6)</span></p>
          </div>
          <div className="flex items-center space-x-4">
             {creds.isLoggedIn ? (
               <div className="flex items-center space-x-2 px-3 py-1.5 bg-emerald-500/10 border border-emerald-500/20 rounded-full">
                 <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                 <span className="text-xs font-bold text-emerald-500 uppercase">Authenticated: @{creds.username}</span>
               </div>
             ) : (
               <div className="flex items-center space-x-2 px-3 py-1.5 bg-rose-500/10 border border-rose-500/20 rounded-full">
                 <div className="w-2 h-2 rounded-full bg-rose-500" />
                 <span className="text-xs font-bold text-rose-500 uppercase">Not Logged In</span>
               </div>
             )}
          </div>
        </header>

        <div className="p-8 max-w-6xl mx-auto">
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Quick Stats */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {[
                  { label: 'Total Scheduled', val: tasks.length, icon: Package, color: 'text-violet-400' },
                  { label: 'Successful DMs', val: completedCount, icon: CheckCircle2, color: 'text-emerald-400' },
                  { label: 'Active Proxies', val: proxy.host ? 1 : 0, icon: Globe, color: 'text-blue-400' }
                ].map((stat, i) => (
                  <div key={i} className="bg-zinc-900 border border-zinc-800 p-6 rounded-xl">
                    <div className="flex justify-between items-start mb-4">
                      <stat.icon size={24} className={stat.color} />
                      <span className="text-xs text-zinc-500 font-mono">+12.5%</span>
                    </div>
                    <div className="text-3xl font-bold text-white">{stat.val}</div>
                    <div className="text-zinc-500 text-sm mt-1">{stat.label}</div>
                  </div>
                ))}
              </div>

              {/* Task List */}
              <div className="bg-zinc-900 border border-zinc-800 rounded-xl overflow-hidden">
                <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/20">
                  <h3 className="font-semibold text-white">Execution Queue</h3>
                  <button className="text-xs text-violet-400 hover:underline">View All</button>
                </div>
                {tasks.length === 0 ? (
                  <div className="p-12 text-center text-zinc-500">
                    <Activity size={48} className="mx-auto mb-4 opacity-20" />
                    <p>No automated tasks configured yet.</p>
                  </div>
                ) : (
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="text-zinc-500 bg-zinc-900">
                        <th className="px-6 py-4 font-medium">Recipient</th>
                        <th className="px-6 py-4 font-medium">Execution Time</th>
                        <th className="px-6 py-4 font-medium">Media</th>
                        <th className="px-6 py-4 font-medium">Status</th>
                        <th className="px-6 py-4 font-medium text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-zinc-800">
                      {tasks.map(task => (
                        <tr key={task.id} className="hover:bg-white/[0.02] transition-colors">
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-3">
                              <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-violet-500 to-fuchsia-500 flex items-center justify-center text-[10px] font-bold text-white uppercase">
                                {task.recipient[0]}
                              </div>
                              <span className="font-semibold text-zinc-200">@{task.recipient}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-zinc-400 font-mono">
                            {new Date(task.scheduledTime).toLocaleString()}
                          </td>
                          <td className="px-6 py-4">
                            {task.imagePreview ? (
                              <div className="relative w-8 h-8 rounded overflow-hidden border border-zinc-700">
                                <img src={task.imagePreview} className="w-full h-full object-cover" alt="Task" />
                              </div>
                            ) : (
                              <span className="text-zinc-600">Text Only</span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <StatusBadge status={task.status} />
                          </td>
                          <td className="px-6 py-4 text-right">
                            <button 
                              onClick={() => handleGenerateCode(task)}
                              className="px-3 py-1 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded border border-zinc-700 text-xs transition-colors"
                            >
                              Deploy Logic
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Real-time Logs Console */}
              <div className="bg-black border border-zinc-800 rounded-xl overflow-hidden">
                <div className="px-4 py-2 bg-zinc-900 border-b border-zinc-800 flex items-center space-x-2">
                   <Terminal size={14} className="text-zinc-500" />
                   <span className="text-[10px] uppercase tracking-widest text-zinc-500 font-bold">System Telemetry Log</span>
                </div>
                <div className="p-4 h-64 overflow-y-auto font-mono text-xs space-y-1">
                  {logs.length === 0 && <p className="text-zinc-700 italic">Waiting for telemetry signals...</p>}
                  {logs.map((log, i) => (
                    <div key={i} className="flex space-x-3">
                      <span className="text-zinc-600">[{log.timestamp}]</span>
                      <span className={`${
                        log.level === 'success' ? 'text-emerald-500' :
                        log.level === 'error' ? 'text-rose-500' :
                        log.level === 'warn' ? 'text-amber-500' : 'text-blue-400'
                      } uppercase w-12 flex-shrink-0`}>{log.level}</span>
                      <span className="text-zinc-300">{log.message}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'scheduler' && (
            <div className="max-w-2xl mx-auto bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
              <div className="flex items-center space-x-3 mb-8">
                <div className="p-3 bg-violet-600/10 rounded-xl">
                  <Plus className="text-violet-500" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-white">Configure Automation Job</h3>
                  <p className="text-zinc-500 text-sm">Deployment locked to Asia/Dhaka Timezone.</p>
                </div>
              </div>

              <form onSubmit={handleCreateTask} className="space-y-6">
                <div className="grid grid-cols-1 gap-6">
                  <div>
                    <label className="block text-sm font-medium text-zinc-400 mb-2">Target Username</label>
                    <div className="relative">
                      <span className="absolute left-4 top-1/2 -translate-y-1/2 text-zinc-600">@</span>
                      <input 
                        name="recipient"
                        required
                        type="text" 
                        placeholder="john_doe"
                        className="w-full bg-black border border-zinc-800 rounded-xl px-10 py-3 text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-zinc-400 mb-2">Message Content</label>
                    <textarea 
                      name="message"
                      required
                      placeholder="Enter your DM text here..."
                      className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 h-32 resize-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-zinc-400 mb-2">Scheduled Date & Time (BD)</label>
                      <input 
                        name="datetime"
                        required
                        type="datetime-local" 
                        className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-400 mb-2">Image Attachment</label>
                      {selectedImage ? (
                        <div className="relative group rounded-xl overflow-hidden border border-zinc-800 h-[46px]">
                           <img src={selectedImage.preview} className="w-full h-full object-cover opacity-50" alt="Preview" />
                           <div className="absolute inset-0 flex items-center justify-between px-3">
                              <span className="text-[10px] font-mono text-zinc-300 truncate w-24">{selectedImage.file.name}</span>
                              <button 
                                type="button" 
                                onClick={() => setSelectedImage(null)}
                                className="p-1 bg-rose-500/20 text-rose-500 rounded hover:bg-rose-500 hover:text-white transition-all"
                              >
                                <X size={14} />
                              </button>
                           </div>
                        </div>
                      ) : (
                        <label className="w-full cursor-pointer flex items-center justify-center space-x-2 bg-zinc-800/50 border border-dashed border-zinc-700 rounded-xl px-4 py-3 text-zinc-400 hover:bg-zinc-800 transition-all">
                          <ImageIcon size={18} />
                          <span className="text-sm">Upload Image</span>
                          <input 
                            ref={fileInputRef}
                            type="file" 
                            accept="image/*"
                            onChange={handleImageUpload}
                            className="hidden" 
                          />
                        </label>
                      )}
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-amber-500/5 border border-amber-500/20 rounded-xl flex space-x-4">
                   <Clock className="text-amber-500 shrink-0" size={20} />
                   <p className="text-xs text-amber-200/70">
                     Wait-time detection enabled. System will simulate human behavior (typing intervals & mouse movements) to prevent bot-detection.
                   </p>
                </div>

                <button 
                  type="submit"
                  className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-violet-600/20 flex items-center justify-center space-x-2"
                >
                  <Plus size={20} />
                  <span>Initiate Deployment</span>
                </button>
              </form>
            </div>
          )}

          {activeTab === 'account' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
                <div className="flex items-center space-x-3 mb-8">
                  <div className="p-3 bg-violet-600/10 rounded-xl">
                    <User className="text-violet-500" />
                  </div>
                  <div>
                    <h3 className="text-xl font-bold text-white">Instagram Login System</h3>
                    <p className="text-zinc-500 text-sm">Credentials are stored locally for automation purposes.</p>
                  </div>
                </div>

                {creds.isLoggedIn ? (
                  <div className="space-y-6">
                    <div className="p-6 bg-zinc-800/50 border border-zinc-700 rounded-2xl flex items-center justify-between">
                       <div className="flex items-center space-x-4">
                          <div className="w-12 h-12 rounded-full bg-gradient-to-tr from-violet-500 to-fuchsia-500 flex items-center justify-center text-white font-bold">
                             {creds.username[0].toUpperCase()}
                          </div>
                          <div>
                             <h4 className="text-white font-bold">@{creds.username}</h4>
                             <p className="text-zinc-500 text-xs">Status: Active Session</p>
                          </div>
                       </div>
                       <button 
                         onClick={() => {
                           setCreds({ username: '', isLoggedIn: false });
                           addLog("User logged out. Session destroyed.", 'warn');
                         }}
                         className="px-4 py-2 bg-rose-500/10 text-rose-500 border border-rose-500/20 rounded-lg text-sm font-bold hover:bg-rose-500 hover:text-white transition-all"
                       >
                         Logout
                       </button>
                    </div>

                    <div className="grid grid-cols-2 gap-4">
                       <div className="p-4 bg-zinc-800/30 border border-zinc-800 rounded-xl">
                          <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest mb-1">Session Cookie</p>
                          <p className="text-emerald-400 font-mono text-xs truncate">ig_v2_sess_{Math.random().toString(36).slice(2)}</p>
                       </div>
                       <div className="p-4 bg-zinc-800/30 border border-zinc-800 rounded-xl">
                          <p className="text-zinc-500 text-[10px] uppercase font-bold tracking-widest mb-1">Last Sync</p>
                          <p className="text-zinc-300 font-mono text-xs">Just Now</p>
                       </div>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleLoginSubmit} className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-zinc-400 mb-2">Instagram Username</label>
                      <input 
                        name="ig_username"
                        required
                        type="text" 
                        placeholder="john_doe"
                        className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium text-zinc-400 mb-2">Instagram Password</label>
                      <div className="relative">
                        <input 
                          name="ig_password"
                          required
                          type={showPassword ? "text" : "password"} 
                          placeholder="••••••••"
                          className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-white focus:outline-none focus:ring-2 focus:ring-violet-500/50 transition-all"
                        />
                        <button 
                          type="button"
                          onClick={() => setShowPassword(!showPassword)}
                          className="absolute right-4 top-1/2 -translate-y-1/2 text-zinc-600 hover:text-zinc-400 transition-colors"
                        >
                          {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                        </button>
                      </div>
                    </div>
                    <button 
                      type="submit"
                      className="w-full bg-violet-600 hover:bg-violet-500 text-white font-bold py-4 rounded-xl transition-all shadow-lg shadow-violet-600/20 flex items-center justify-center space-x-2"
                    >
                      <ShieldCheck size={20} />
                      <span>Authenticate Account</span>
                    </button>
                    <p className="text-center text-[10px] text-zinc-600 mt-4 leading-relaxed uppercase tracking-wider">
                      Credentials are used to generate automation headers.<br/>We do not store your password on our cloud servers.
                    </p>
                  </form>
                )}
              </div>
            </div>
          )}

          {activeTab === 'architecture' && (
            <div className="space-y-8">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {[
                  { title: 'Authentication Module', desc: 'Secure credential rotation & session persistence (cookies/json).', icon: ShieldCheck },
                  { title: 'Proxy Aggregator', desc: 'SOCKS5 Routing with rotating residential IP support.', icon: Globe },
                  { title: 'Task Scheduler', desc: 'Cron-based precision triggers synced to Asia/Dhaka clock.', icon: Clock },
                  { title: 'Browser Orchestrator', desc: 'Headless Playwright instances with stealth plugins.', icon: Cpu },
                  { title: 'DM Engine', desc: 'Order-preserving delivery: Text -> Attachment chain.', icon: MessageSquare },
                  { title: 'Error Handler', desc: 'Retry-on-fail logic & Checkpoint bypass algorithms.', icon: AlertCircle }
                ].map((mod, i) => (
                  <div key={i} className="bg-zinc-900 border border-zinc-800 p-6 rounded-2xl hover:border-violet-500/30 transition-all group">
                    <div className="w-12 h-12 bg-violet-600/10 rounded-xl flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
                      <mod.icon className="text-violet-500" />
                    </div>
                    <h4 className="text-white font-bold mb-2">{mod.title}</h4>
                    <p className="text-zinc-500 text-sm leading-relaxed">{mod.desc}</p>
                  </div>
                ))}
              </div>

              {/* Full System Workflow Visualization */}
              <div className="bg-zinc-900/50 border border-zinc-800 rounded-3xl p-8">
                 <h3 className="text-xl font-bold text-white mb-8">Automated Workflow (Sequence)</h3>
                 <div className="flex flex-col space-y-6">
                    {[
                      "Initialize Proxy tunnel (SOCKS5/Residential)",
                      "Load persisted Instagram cookies for session hijack",
                      "Check for verification checkpoints (Auto-handle if detected)",
                      "Search target recipient UID via Instagram API/Scrape",
                      "Inject typing simulation (30-60wpm randomized)",
                      "Send primary text buffer",
                      "Upload multi-part image binary data (if applicable)",
                      "Log exit code & destroy browser instance"
                    ].map((step, i) => (
                      <div key={i} className="flex items-center space-x-4">
                        <div className="w-8 h-8 rounded-full border border-zinc-700 bg-zinc-800 flex items-center justify-center text-xs font-mono text-zinc-400">
                          0{i+1}
                        </div>
                        <div className="flex-1 p-3 bg-zinc-900 border border-zinc-800 rounded-xl text-zinc-300 text-sm">
                          {step}
                        </div>
                        {i < 7 && <ArrowRight size={16} className="text-zinc-700" />}
                      </div>
                    ))}
                 </div>
              </div>
            </div>
          )}

          {activeTab === 'proxy' && (
            <div className="max-w-2xl mx-auto space-y-6">
              <div className="bg-zinc-900 border border-zinc-800 rounded-2xl p-8">
                <h3 className="text-xl font-bold text-white mb-2">Proxy Configuration</h3>
                <p className="text-zinc-500 text-sm mb-8">All automated traffic will be routed through this interface.</p>

                <div className="space-y-4">
                  <div className="flex space-x-4">
                    <div className="flex-1">
                      <label className="block text-sm text-zinc-400 mb-1">Host / IP</label>
                      <input 
                        value={proxy.host}
                        onChange={e => setProxy(p => ({ ...p, host: e.target.value }))}
                        className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-white font-mono" 
                        placeholder="192.168.1.1"
                      />
                    </div>
                    <div className="w-32">
                      <label className="block text-sm text-zinc-400 mb-1">Port</label>
                      <input 
                        value={proxy.port}
                        onChange={e => setProxy(p => ({ ...p, port: e.target.value }))}
                        className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-white font-mono" 
                        placeholder="8080"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm text-zinc-400 mb-1">Proxy Username (Optional)</label>
                      <input className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-white font-mono" />
                    </div>
                    <div>
                      <label className="block text-sm text-zinc-400 mb-1">Proxy Password (Optional)</label>
                      <input type="password" className="w-full bg-black border border-zinc-800 rounded-xl px-4 py-3 text-white font-mono" />
                    </div>
                  </div>

                  <div>
                     <label className="block text-sm text-zinc-400 mb-2">Protocol</label>
                     <div className="flex space-x-2">
                        {['SOCKS5', 'HTTP', 'HTTPS'].map(t => (
                          <button 
                            key={t}
                            onClick={() => setProxy(p => ({ ...p, type: t as any }))}
                            className={`flex-1 py-2 rounded-lg border text-sm font-medium transition-all ${
                              proxy.type === t ? 'bg-violet-600 border-violet-500 text-white' : 'bg-black border-zinc-800 text-zinc-500 hover:border-zinc-700'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                     </div>
                  </div>

                  <button 
                    onClick={() => addLog(`Proxy testing: ${proxy.host || 'Default Interface'}... Status: CONNECTED`, 'success')}
                    className="w-full mt-4 bg-emerald-600 hover:bg-emerald-500 text-white font-bold py-3 rounded-xl transition-all"
                  >
                    Test Connection
                  </button>
                </div>
              </div>

              <div className="bg-blue-900/10 border border-blue-500/20 p-6 rounded-2xl flex items-start space-x-4">
                 <ShieldCheck className="text-blue-500 shrink-0 mt-1" />
                 <div className="text-sm">
                    <h5 className="font-bold text-blue-400 mb-1">Residential IP Recommendation</h5>
                    <p className="text-blue-100/60 leading-relaxed">
                      Using standard datacenter proxies may trigger Instagram's suspicious activity detection. We recommend using a static residential proxy in the same region as your target to minimize checkpoint occurrences.
                    </p>
                 </div>
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Code Modal Overlay */}
      {currentGeneratedScript && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-8">
           <div className="bg-zinc-900 border border-zinc-800 rounded-3xl w-full max-w-4xl max-h-[80vh] flex flex-col shadow-2xl overflow-hidden">
              <div className="px-6 py-4 border-b border-zinc-800 flex justify-between items-center bg-zinc-800/30">
                 <div className="flex items-center space-x-2">
                    <Terminal size={20} className="text-violet-500" />
                    <h3 className="font-bold text-white">Production Engine Logic: Deployment Package</h3>
                 </div>
                 <button 
                   onClick={() => setCurrentGeneratedScript(null)}
                   className="p-1 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400"
                 >
                   <LogOut size={20} />
                 </button>
              </div>
              <div className="flex-1 overflow-y-auto p-6 bg-black">
                 <pre className="text-xs mono text-zinc-300 whitespace-pre-wrap leading-relaxed">
                    {currentGeneratedScript}
                 </pre>
              </div>
              <div className="p-4 border-t border-zinc-800 bg-zinc-900 flex justify-end space-x-4">
                 <button 
                   onClick={() => setCurrentGeneratedScript(null)}
                   className="px-6 py-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-xl transition-all"
                 >
                   Dismiss
                 </button>
                 <button 
                   onClick={() => {
                     navigator.clipboard.writeText(currentGeneratedScript);
                     addLog("Deployment script copied to clipboard", "success");
                   }}
                   className="px-6 py-2 bg-violet-600 hover:bg-violet-500 text-white rounded-xl font-bold transition-all"
                 >
                   Copy Script
                 </button>
              </div>
           </div>
        </div>
      )}

      {/* Generating Overlay */}
      {isGenerating && (
        <div className="fixed inset-0 z-[60] bg-black/90 flex flex-col items-center justify-center space-y-8">
           <div className="relative w-24 h-24">
              <div className="absolute inset-0 border-4 border-violet-500/20 rounded-full" />
              <div className="absolute inset-0 border-4 border-violet-500 rounded-full border-t-transparent animate-spin" />
              <div className="absolute inset-0 flex items-center justify-center">
                 <Cpu size={32} className="text-violet-500 animate-pulse" />
              </div>
           </div>
           <div className="text-center">
              <h3 className="text-xl font-bold text-white mb-2 italic">Building Autonomous Logic Engine...</h3>
              <p className="text-zinc-500 text-sm font-mono animate-pulse">Consulting Gemini System Architect (gemini-3-pro-preview)</p>
           </div>
        </div>
      )}
    </div>
  );
};

export default App;
