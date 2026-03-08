import React, { useEffect } from 'react';
import { motion } from 'motion/react';
import confetti from 'canvas-confetti';
import { Shield, Award, Users, MessageSquare, FileText, Settings, LogOut, CheckCircle, XCircle, ScrollText } from 'lucide-react';

const getHeaders = () => {
  const token = localStorage.getItem('knight_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { 'Authorization': `Bearer ${token}` } : {})
  };
};

export const Dashboard = ({ user, onLogout, onRefresh }: { user: any, onLogout: () => void, onRefresh: () => void }) => {
  const [activeTab, setActiveTab] = React.useState('rank');

  const getWelcomeName = () => {
    if (user.role === 'admin') return "The King";
    const emailPrefix = user.email.split('@')[0];
    // Convert jobimyles to Jobi Myles
    // This is a simple heuristic: split by common separators or just capitalize
    // For jobimyles, we can try to find where names might split or just capitalize the whole thing nicely
    // User example: jobimyles -> Jobi Myles. 
    // Let's assume the user wants us to try and split it if possible, or just capitalize.
    // A simple way is to capitalize the first letter and maybe look for mid-string caps if they exist, 
    // but usually email prefixes are lowercase. 
    // Let's just capitalize the first letter of each "word" if we can guess them, 
    // or just the first letter if not.
    return emailPrefix
      .replace(/([a-z])([A-Z])/g, '$1 $2') // split camelCase
      .replace(/[._-]/g, ' ') // replace separators with space
      .split(' ')
      .map((word: string) => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  useEffect(() => {
    if (user.gender === 'female' && user.rank_level === 8) {
      confetti({
        particleCount: 150,
        spread: 70,
        origin: { y: 0.6 },
        colors: ['#d4af37', '#1e3a8a', '#991b1b']
      });
    }
  }, [user.rank_level, user.gender]);

  const menuItems = [
    { id: 'rank', label: 'Rank', icon: Shield },
    { id: 'guild', label: 'Guild Hall', icon: Users },
    { id: 'discuss', label: 'Discuss', icon: ScrollText },
    { id: 'missions', label: 'Missions', icon: Award },
    { id: 'messenger', label: 'Messenger', icon: MessageSquare },
    { id: 'certificate', label: 'Certificate', icon: FileText },
    { id: 'database', label: 'Database', icon: Settings, adminOnly: true },
    { id: 'admin', label: 'Orders', icon: Settings, adminOnly: true },
  ];

  return (
    <div className="min-h-screen flex flex-col md:flex-row bg-parchment">
      {/* Sidebar */}
      <aside className="w-full md:w-64 bg-ink text-gold p-4 md:p-6 flex flex-col border-b md:border-b-0 md:border-r border-gold/20">
        <div className="flex items-center gap-3 mb-6 md:mb-12">
          <div className="wax-seal w-8 h-8 md:w-10 md:h-10">
            <Shield size={16} className="text-white md:hidden" />
            <Shield size={20} className="text-white hidden md:block" />
          </div>
          <h1 className="font-cinzel text-sm md:text-lg leading-tight uppercase tracking-wider">THE KNIGHT<br className="hidden md:block"/> OF THE ORDER</h1>
        </div>

        <nav className="flex md:flex-col overflow-x-auto md:overflow-x-visible pb-2 md:pb-0 gap-2 scrollbar-hide">
          {menuItems.map(item => {
            if (item.adminOnly && user.role !== 'admin') return null;
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`flex-shrink-0 md:flex-shrink-1 flex items-center gap-2 md:gap-3 px-3 md:px-4 py-2 md:py-3 rounded-sm font-cinzel text-xs md:text-base transition-all ${
                  activeTab === item.id 
                    ? 'bg-gold text-ink shadow-lg shadow-gold/20' 
                    : 'hover:bg-white/5 text-gold/70 hover:text-gold'
                }`}
              >
                <Icon size={16} className="md:w-5 md:h-5" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <button 
          onClick={onLogout}
          className="hidden md:flex mt-auto items-center gap-3 px-4 py-3 text-crimson hover:bg-crimson/10 rounded-sm font-cinzel transition-all"
        >
          <LogOut size={20} />
          <span>ABANDON</span>
        </button>
      </aside>

      {/* Main Content */}
      <main className="flex-1 p-4 md:p-8 overflow-y-auto">
        <header className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-6 mb-8 md:mb-12 pb-6 border-b border-gold/20">
          <div>
            <p className="font-cinzel text-steel-gray text-[10px] sm:text-xs uppercase tracking-[0.2em] mb-2">Status: {user.role === 'admin' ? 'Grand Master' : 'Noble'}</p>
            <h2 className="text-2xl xs:text-3xl md:text-5xl font-cinzel text-royal-blue leading-tight">Welcome, {getWelcomeName()}</h2>
          </div>
          <div className="text-left sm:text-right w-full sm:w-auto">
            <p className="font-cinzel text-gold text-[10px] sm:text-xs uppercase tracking-[0.2em] mb-2">Current Rank</p>
            <p className="text-xl sm:text-3xl font-cinzel text-ink">{user.rank_name || 'Seeker'}</p>
          </div>
        </header>

        <motion.div
          key={activeTab}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.4 }}
        >
          {activeTab === 'rank' && <RankSection user={user} onRefresh={onRefresh} />}
          {activeTab === 'guild' && <GuildSection />}
          {activeTab === 'discuss' && <DiscussSection user={user} />}
          {activeTab === 'missions' && <MissionsSection />}
          {activeTab === 'certificate' && <CertificateSection user={user} />}
          {activeTab === 'messenger' && <MessengerSection user={user} />}
          {activeTab === 'database' && <DatabaseSection />}
          {activeTab === 'admin' && <AdminSection />}
        </motion.div>
      </main>
    </div>
  );
};

const DiscussSection = ({ user }: { user: any }) => {
  const [posts, setPosts] = React.useState<any[]>([]);
  const [newPost, setNewPost] = React.useState({ title: '', content: '' });
  const [loading, setLoading] = React.useState(true);

  const fetchPosts = () => {
    fetch('/api/posts', { headers: getHeaders() })
      .then(res => res.json())
      .then(data => {
        setPosts(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        setPosts([]);
        setLoading(false);
      });
  };

  React.useEffect(() => {
    fetchPosts();
  }, []);

  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/posts', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(newPost)
    });
    if (res.ok) {
      setNewPost({ title: '', content: '' });
      fetchPosts();
      alert("Decree published successfully!");
    } else {
      const data = await res.json();
      alert(`Failed to publish decree: ${data.error || 'Unknown error'}`);
    }
  };

  if (loading) return <div className="text-center font-cinzel text-gold animate-pulse">Unrolling the scrolls of discussion...</div>;

  return (
    <div className="space-y-8 max-w-4xl mx-auto">
      {user.role === 'admin' && (
        <div className="parchment-card p-8 border-b-4 border-b-gold">
          <h3 className="text-2xl font-cinzel text-royal-blue mb-6">DECREE TO THE REALM</h3>
          <form onSubmit={handleCreatePost} className="space-y-4">
            <input
              type="text"
              placeholder="Title of Decree"
              className="w-full p-3 bg-white/50 border border-gold/20 font-cinzel text-sm"
              value={newPost.title}
              onChange={e => setNewPost({...newPost, title: e.target.value})}
              required
            />
            <textarea
              placeholder="Write your decree here..."
              className="w-full p-3 bg-white/50 border border-gold/20 font-garamond h-32"
              value={newPost.content}
              onChange={e => setNewPost({...newPost, content: e.target.value})}
              required
            />
            <button type="submit" className="btn-gold w-full">PUBLISH DECREE</button>
          </form>
        </div>
      )}

      <div className="space-y-6">
        {posts.map(post => (
          <div key={post.id} className="parchment-card p-8">
            <div className="flex justify-between items-start mb-4">
              <h3 className="text-2xl font-cinzel text-ink">{post.title}</h3>
              <span className="text-xs font-cinzel text-gold uppercase tracking-widest">
                {new Date(post.created_at).toLocaleDateString()}
              </span>
            </div>
            <p className="text-steel-gray font-garamond leading-relaxed whitespace-pre-wrap mb-6">
              {post.content}
            </p>
            <div className="flex items-center gap-2 border-t border-gold/10 pt-4">
              <div className="w-6 h-6 rounded-full bg-gold/20 flex items-center justify-center">
                <Shield size={12} className="text-gold" />
              </div>
              <span className="text-xs font-cinzel text-steel-gray">Decreed by {post.author_name}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const GuildSection = () => (
  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
    <div className="parchment-card p-8">
      <h3 className="text-2xl font-cinzel text-royal-blue mb-4">THE GREAT HALL</h3>
      <p className="text-steel-gray leading-relaxed">
        Here, the knights of the order gather to share tales of valor and discuss the future of the kingdom. 
        The air is thick with the scent of old parchment and beeswax.
      </p>
      <div className="mt-6 p-4 bg-gold/5 border border-gold/20 rounded-sm italic text-sm">
        "Honor is not given, it is forged in the fires of service." - The First King
      </div>
    </div>
    <div className="parchment-card p-8">
      <h3 className="text-2xl font-cinzel text-royal-blue mb-4">ACTIVE GUILDS</h3>
      <ul className="space-y-4">
        <li className="flex items-center gap-3">
          <div className="w-2 h-2 bg-gold rotate-45" />
          <span>The Guild of Scribes</span>
        </li>
        <li className="flex items-center gap-3">
          <div className="w-2 h-2 bg-gold rotate-45" />
          <span>The Order of the Silver Shield</span>
        </li>
        <li className="flex items-center gap-3">
          <div className="w-2 h-2 bg-gold rotate-45" />
          <span>The Watchers of the North</span>
        </li>
      </ul>
    </div>
  </div>
);

const MissionsSection = () => {
  const [missions, setMissions] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch('/api/user/missions', { headers: getHeaders() })
      .then(res => res.json())
      .then(data => {
        setMissions(Array.isArray(data) ? data : []);
        setLoading(false);
      })
      .catch(() => {
        setMissions([]);
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="text-center font-cinzel text-gold animate-pulse">Consulting the scrolls...</div>;

  return (
    <div className="space-y-8">
      {missions.length === 0 && (
        <div className="parchment-card p-12 text-center">
          <p className="font-cinzel text-steel-gray italic">No active missions in the realm.</p>
        </div>
      )}
      
      {missions.map((mission) => (
        <div key={mission.id} className={`parchment-card p-8 border-l-4 ${mission.type === 'personal' ? 'border-l-gold' : 'border-l-crimson'}`}>
          <div className="flex justify-between items-start mb-4">
            <h3 className={`text-2xl font-cinzel ${mission.type === 'personal' ? 'text-gold' : 'text-crimson'}`}>
              {mission.type === 'personal' ? 'QUEST: ' : 'MISSION: '}{mission.title}
            </h3>
            <span className={`px-3 py-1 text-xs font-cinzel ${
              mission.type === 'personal' ? 'bg-gold/10 text-gold' : 'bg-crimson/10 text-crimson'
            }`}>
              {mission.type === 'personal' ? 'PERSONAL QUEST' : 'GLOBAL MISSION'}
            </span>
          </div>
          <p className="text-steel-gray mb-6 leading-relaxed">
            {mission.description}
          </p>
          <button className="btn-knight">ACCEPT DUTY</button>
        </div>
      ))}
    </div>
  );
};

const AdminSection = () => {
  const [members, setMembers] = React.useState<any[]>([]);
  const [missions, setMissions] = React.useState<any[]>([]);
  const [newMission, setNewMission] = React.useState({ title: '', description: '', type: 'global', userId: '' });
  const [loading, setLoading] = React.useState(true);

  const fetchData = async () => {
    try {
      const headers = getHeaders();
      const [mRes, missRes] = await Promise.all([
        fetch('/api/admin/members', { headers }),
        fetch('/api/admin/missions', { headers })
      ]);
      const mData = await mRes.json();
      const missData = await missRes.json();
      setMembers(Array.isArray(mData) ? mData : []);
      setMissions(Array.isArray(missData) ? missData : []);
    } catch (err) {
      console.error("Failed to fetch admin data", err);
      setMembers([]);
      setMissions([]);
    } finally {
      setLoading(false);
    }
  };

  React.useEffect(() => {
    fetchData();
  }, []);

  const handlePromote = async (id: number) => {
    const res = await fetch(`/api/admin/promote/${id}`, { 
      method: 'POST',
      headers: getHeaders()
    });
    if (res.ok) fetchData();
    else alert((await res.json()).error);
  };

  const handleDemote = async (id: number) => {
    const res = await fetch(`/api/admin/demote/${id}`, { 
      method: 'POST',
      headers: getHeaders()
    });
    if (res.ok) fetchData();
    else alert((await res.json()).error);
  };

  const handleCreateMission = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/missions', {
      method: 'POST',
      headers: getHeaders(),
      body: JSON.stringify(newMission)
    });
    if (res.ok) {
      setNewMission({ title: '', description: '', type: 'global', userId: '' });
      fetchData();
    }
  };

  const handleDeleteMission = async (id: number) => {
    await fetch(`/api/admin/missions/${id}`, { 
      method: 'DELETE',
      headers: getHeaders()
    });
    fetchData();
  };

  if (loading) return <div className="text-center font-cinzel text-gold animate-pulse">Gathering the High Council...</div>;

  return (
    <div className="space-y-12">
      {/* Members Management */}
      <div className="parchment-card p-8">
        <h3 className="text-2xl font-cinzel text-royal-blue mb-6 border-b border-gold/20 pb-4">MEMBER ROSTER</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="font-cinzel text-gold border-b border-gold/10">
                <th className="pb-4">KNIGHT</th>
                <th className="pb-4">RANK</th>
                <th className="pb-4 text-right">COMMANDS</th>
              </tr>
            </thead>
            <tbody className="font-garamond">
              {members.map(m => (
                <tr key={m.id} className="border-b border-gold/5">
                  <td className="py-4">
                    <div className="font-medium text-ink">{m.real_name}</div>
                    <div className="text-xs text-steel-gray italic">{m.email}</div>
                  </td>
                  <td className="py-4 font-cinzel text-sm">{m.rank_name} (Lvl {m.rank_level})</td>
                  <td className="py-4 text-right space-x-2">
                    <button 
                      onClick={() => handlePromote(m.id)}
                      className="px-3 py-1 bg-emerald-100 text-emerald-700 text-xs font-cinzel rounded hover:bg-emerald-200 transition-colors"
                    >
                      PROMOTE
                    </button>
                    <button 
                      onClick={() => handleDemote(m.id)}
                      className="px-3 py-1 bg-crimson/10 text-crimson text-xs font-cinzel rounded hover:bg-crimson/20 transition-colors"
                    >
                      DEMOTE
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mission Management */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="parchment-card p-8">
          <h3 className="text-2xl font-cinzel text-royal-blue mb-6 border-b border-gold/20 pb-4">DECREE NEW MISSION</h3>
          <form onSubmit={handleCreateMission} className="space-y-4">
            <input
              type="text"
              placeholder="Mission Title"
              className="w-full p-2 bg-white/50 border border-gold/20 font-garamond"
              value={newMission.title}
              onChange={e => setNewMission({...newMission, title: e.target.value})}
              required
            />
            <textarea
              placeholder="Description of the task..."
              className="w-full p-2 bg-white/50 border border-gold/20 font-garamond h-24"
              value={newMission.description}
              onChange={e => setNewMission({...newMission, description: e.target.value})}
              required
            />
            <div className="flex gap-4">
              <select 
                className="flex-1 p-2 bg-white/50 border border-gold/20 font-cinzel text-xs"
                value={newMission.type}
                onChange={e => setNewMission({...newMission, type: e.target.value})}
              >
                <option value="global">Global Mission</option>
                <option value="personal">Personal Quest</option>
              </select>
              {newMission.type === 'personal' && (
                <select 
                  className="flex-1 p-2 bg-white/50 border border-gold/20 font-cinzel text-xs"
                  value={newMission.userId}
                  onChange={e => setNewMission({...newMission, userId: e.target.value})}
                  required
                >
                  <option value="">Select Knight</option>
                  {members.map(m => <option key={m.id} value={m.id}>{m.real_name}</option>)}
                </select>
              )}
            </div>
            <button type="submit" className="w-full btn-gold">SEAL DECREE</button>
          </form>
        </div>

        <div className="parchment-card p-8">
          <h3 className="text-2xl font-cinzel text-royal-blue mb-6 border-b border-gold/20 pb-4">ACTIVE DECREES</h3>
          <div className="space-y-4 max-h-[400px] overflow-y-auto pr-2">
            {missions.map(miss => (
              <div key={miss.id} className="p-4 border border-gold/10 bg-gold/5 rounded relative group">
                <button 
                  onClick={() => handleDeleteMission(miss.id)}
                  className="absolute top-2 right-2 text-crimson opacity-0 group-hover:opacity-100 transition-opacity"
                >
                  <XCircle size={16} />
                </button>
                <h4 className="font-cinzel text-sm text-ink">{miss.title}</h4>
                <p className="text-xs text-steel-gray italic mb-1">{miss.type === 'personal' ? 'Personal' : 'Global'}</p>
                <p className="text-xs text-steel-gray line-clamp-2">{miss.description}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};

const RankSection = ({ user, onRefresh }: { user: any, onRefresh: () => void }) => {
  const handleSelfPromote = async () => {
    const res = await fetch('/api/admin/self-promote', { 
      method: 'POST',
      headers: getHeaders()
    });
    const data = await res.json();
    if (res.ok) {
      alert(`Success! You have ascended to: ${data.nextRank}`);
      onRefresh();
    } else {
      alert(data.error);
    }
  };

  const maxLevel = user.gender === 'female' ? 10 : 13;
  const levels = Array.from({ length: maxLevel }, (_, i) => i + 1);

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 md:gap-8">
      <div className="lg:col-span-2 parchment-card p-4 md:p-8">
        <h3 className="text-xl md:text-2xl font-cinzel text-royal-blue mb-6 border-b border-gold/20 pb-4">PATH TO GLORY</h3>
        <div className="relative">
          <div className="absolute left-3 md:left-4 top-0 bottom-0 w-0.5 bg-gold/20" />
          {levels.map((level) => (
            <div key={level} className="relative pl-10 md:pl-12 mb-6 md:mb-8">
              <div className={`absolute left-0 top-1 w-6 h-6 md:w-8 md:h-8 rounded-full border-2 flex items-center justify-center z-10 text-[10px] md:text-base ${
                user.rank_level >= level ? 'bg-gold border-gold text-ink' : 'bg-parchment border-gold/20 text-gold/30'
              }`}>
                {level}
              </div>
              <div>
                <h4 className={`font-cinzel text-sm md:text-lg ${user.rank_level >= level ? 'text-ink' : 'text-steel-gray'}`}>
                  Rank {level}: {user.rank_level === level ? user.rank_name : (level === 1 ? 'Seeker' : '...')}
                </h4>
                <p className="text-[10px] md:text-sm text-steel-gray italic">Requirement: {level * 7} days of service</p>
              </div>
            </div>
          ))}
        </div>
      </div>
      
      <div className="space-y-6 md:space-y-8">
        <div className="parchment-card p-6 text-center">
          <div className="wax-seal w-12 h-12 md:w-16 md:h-16 mx-auto mb-4">
            <Award size={24} className="text-white md:hidden" />
            <Award size={32} className="text-white hidden md:block" />
          </div>
          <h4 className="font-cinzel text-lg md:text-xl mb-2">NEXT PROMOTION</h4>
          <p className="text-xs md:text-base text-steel-gray mb-4">The King's scouts are watching your progress.</p>
          <div className="w-full bg-gold/10 h-2 rounded-full overflow-hidden border border-gold/20">
            <motion.div 
              initial={{ width: 0 }}
              animate={{ width: '65%' }}
              className="h-full bg-gold"
            />
          </div>
          <p className="text-[10px] md:text-xs font-cinzel mt-2 text-gold">65% TOWARDS NEXT RANK</p>
          
          {user.role === 'admin' && (
            <button 
              onClick={handleSelfPromote}
              className="mt-6 w-full btn-gold text-[10px] md:text-xs py-2"
            >
              ASCEND (SELF-PROMOTE)
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

const CertificateSection = ({ user }: { user: any }) => {
  const handleDownload = async () => {
    try {
      const res = await fetch(`/api/certificates/download/${user.id}`, {
        headers: getHeaders()
      });
      if (res.ok) {
        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `certificate_${user.id}.pdf`;
        document.body.appendChild(a);
        a.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(a);
      } else {
        alert("Failed to download certificate. Are you worthy?");
      }
    } catch (err) {
      alert("Connection to the Royal Scribes failed.");
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-2">
      <div className="parchment-card p-6 md:p-12 border-double border-2 md:border-4 border-gold/40 shadow-2xl relative">
        {/* Decorative corners */}
        <div className="absolute top-2 left-2 md:top-4 md:left-4 w-8 h-8 md:w-12 md:h-12 border-t-2 border-l-2 border-gold/50" />
        <div className="absolute top-2 right-2 md:top-4 md:right-4 w-8 h-8 md:w-12 md:h-12 border-t-2 border-r-2 border-gold/50" />
        <div className="absolute bottom-2 left-2 md:bottom-4 md:left-4 w-8 h-8 md:w-12 md:h-12 border-b-2 border-l-2 border-gold/50" />
        <div className="absolute bottom-2 right-2 md:bottom-4 md:right-4 w-8 h-8 md:w-12 md:h-12 border-b-2 border-r-2 border-gold/50" />

        <div className="text-center space-y-4 md:space-y-8">
          <h2 className="text-2xl xs:text-3xl md:text-5xl font-cinzel text-royal-blue tracking-widest leading-tight">DIPLOMA OF HONOR</h2>
          <p className="font-cormorant italic text-sm md:text-xl">By the Grace of the King and the High Council</p>
          
          <div className="py-4 md:py-8">
            <p className="font-garamond text-sm md:text-lg mb-2">This is to certify that</p>
            <h3 className="text-xl xs:text-2xl md:text-4xl font-cinzel text-ink border-b-2 border-gold/20 inline-block px-4 md:px-12 py-2">
              {user.real_name}
            </h3>
            <p className="font-garamond text-sm md:text-lg mt-4">has achieved the distinguished rank of</p>
            <h4 className="text-lg md:text-3xl font-cinzel text-gold mt-2">{user.rank_name}</h4>
          </div>

          <div className="flex flex-col sm:flex-row justify-between items-center sm:items-end pt-6 md:pt-12 gap-6">
            <div className="text-center sm:text-left">
              <p className="font-cinzel text-[10px] text-steel-gray">SERIAL NUMBER</p>
              <p className="font-mono text-xs md:text-sm">KO-2026-{user.id.toString().padStart(4, '0')}-X</p>
            </div>
            
            <div className="flex flex-col items-center">
              <div className="wax-seal w-12 h-12 md:w-16 md:h-16 mb-2">
                <span className="text-white font-cinzel font-bold text-sm md:text-base">K</span>
              </div>
              <p className="font-cinzel text-[10px]">THE KING'S SEAL</p>
            </div>

            <div className="text-center sm:text-right">
              <p className="font-cinzel text-[10px] text-steel-gray">ISSUE DATE</p>
              <p className="font-garamond text-sm md:text-base">7th of March, 2026</p>
            </div>
          </div>
        </div>
      </div>
      
      <div className="mt-8 flex flex-col sm:flex-row justify-center gap-4">
        <button 
          onClick={handleDownload}
          className="btn-gold flex items-center justify-center gap-2"
        >
          <FileText size={18} />
          DOWNLOAD PDF
        </button>
        <button className="btn-knight flex items-center justify-center gap-2">
          <Users size={18} />
          VERIFY PUBLICLY
        </button>
      </div>
    </div>
  );
};

const MessengerSection = ({ user }: { user: any }) => (
  <div className="parchment-card p-8 max-w-2xl mx-auto text-center">
    <MessageSquare size={48} className="text-gold mx-auto mb-6" />
    <h3 className="text-2xl font-cinzel text-royal-blue mb-4">ROYAL MESSENGER</h3>
    <p className="text-steel-gray mb-8">Join our official WhatsApp Community to receive royal decrees and connect with fellow knights.</p>
    
    <div className="space-y-4">
      <a 
        href={user.whatsapp_link || 'https://chat.whatsapp.com/invite/example'}
        target="_blank"
        rel="noopener noreferrer"
        className="block w-full py-4 bg-[#25D366] text-white font-cinzel rounded-sm hover:opacity-90 transition-all flex items-center justify-center gap-3"
      >
        <MessageSquare size={20} />
        JOIN WHATSAPP COMMUNITY
      </a>
      <p className="text-xs text-steel-gray italic">By clicking, you will be transported to the community gates.</p>
    </div>
  </div>
);

const DatabaseSection = () => {
  const [status, setStatus] = React.useState<any>(null);
  const [loading, setLoading] = React.useState(true);

  React.useEffect(() => {
    fetch('/api/admin/db-status', { headers: getHeaders() })
      .then(res => res.json())
      .then(data => {
        setStatus(data);
        setLoading(false);
      })
      .catch(() => {
        setStatus({ sqlite: 'Active', supabase: 'Error' });
        setLoading(false);
      });
  }, []);

  if (loading) return <div className="text-center font-cinzel text-gold animate-pulse">Consulting the Scribes of the Database...</div>;

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="parchment-card p-8">
        <h3 className="text-2xl font-cinzel text-royal-blue mb-6 border-b border-gold/20 pb-4">REALM DATABASE STATUS</h3>
        
        <div className="space-y-6">
          <div className="flex items-center justify-between p-4 bg-white/50 border border-gold/10 rounded">
            <div className="flex items-center gap-3">
              <div className="w-3 h-3 rounded-full bg-emerald-500 shadow-lg shadow-emerald-500/20" />
              <span className="font-cinzel text-ink">Local Scribes (SQLite)</span>
            </div>
            <span className="text-xs font-cinzel text-emerald-600 font-bold uppercase tracking-widest">{status.sqlite}</span>
          </div>

          <div className="flex items-center justify-between p-4 bg-white/50 border border-gold/10 rounded">
            <div className="flex items-center gap-3">
              <div className={`w-3 h-3 rounded-full ${status.supabase === 'Active' ? 'bg-emerald-500 shadow-emerald-500/20' : 'bg-crimson shadow-crimson/20'} shadow-lg`} />
              <span className="font-cinzel text-ink">Cloud Citadel (Supabase)</span>
            </div>
            <span className={`text-xs font-cinzel font-bold uppercase tracking-widest ${status.supabase === 'Active' ? 'text-emerald-600' : 'text-crimson'}`}>
              {status.supabase}
            </span>
          </div>

          {status.error && (
            <div className="p-4 bg-crimson/5 border border-crimson/20 rounded text-crimson text-xs font-mono">
              Error: {status.error}
            </div>
          )}

          <div className="p-6 bg-gold/5 border border-gold/20 rounded-sm">
            <p className="text-sm text-steel-gray italic">
              "The strength of the kingdom lies not just in its walls, but in the integrity of its records."
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
