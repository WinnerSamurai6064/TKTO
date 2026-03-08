import React, { useState } from 'react';
import { motion } from 'motion/react';
import { Shield, Mail, Lock, User, Users } from 'lucide-react';

export const AuthPage = ({ onAuthSuccess }: { onAuthSuccess: (user: any) => void }) => {
  const [isLogin, setIsLogin] = useState(true);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    realName: '',
    gender: 'male',
    organizationId: ''
  });
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    
    const endpoint = isLogin ? '/api/auth/login' : '/api/auth/signup';
    try {
      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });
      const data = await res.json();
      if (res.ok) {
        if (isLogin) {
          if (data.token) {
            localStorage.setItem('knight_token', data.token);
          }
          onAuthSuccess(data.user);
        } else {
          setIsLogin(true);
          alert('Account created! Please login.');
        }
      } else {
        setError(data.error);
      }
    } catch (err) {
      setError('Connection failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[url('https://www.transparenttextures.com/patterns/dark-matter.png')]">
      <motion.div 
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
        className="parchment-card w-full max-w-md p-6 md:p-8 border-gold/40"
      >
        <div className="flex justify-center mb-4 md:mb-6">
          <div className="p-3 md:p-4 rounded-full bg-royal-blue/10 border border-gold/20">
            <Shield className="text-gold w-8 h-8 md:w-12 md:h-12" />
          </div>
        </div>

        <h2 className="text-xl md:text-3xl text-center mb-6 md:mb-8 font-cinzel text-royal-blue">
          {isLogin ? 'ENTER THE ORDER' : 'JOIN THE KNIGHTHOOD'}
        </h2>

        {error && (
          <div className="mb-4 p-3 bg-crimson/10 border border-crimson/30 text-crimson text-sm rounded">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {!isLogin && (
            <>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-steel-gray" size={18} />
                <input
                  type="text"
                  placeholder="Real Name"
                  required
                  className="w-full pl-10 pr-4 py-2 bg-white/50 border border-gold/20 focus:border-gold outline-none transition-all"
                  value={formData.realName}
                  onChange={e => setFormData({...formData, realName: e.target.value})}
                />
              </div>
              <div className="flex gap-4">
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="gender" 
                    value="male" 
                    checked={formData.gender === 'male'}
                    onChange={e => setFormData({...formData, gender: e.target.value})}
                  />
                  <span className="font-cinzel text-xs">Squire</span>
                </label>
                <label className="flex items-center gap-2 cursor-pointer">
                  <input 
                    type="radio" 
                    name="gender" 
                    value="female" 
                    checked={formData.gender === 'female'}
                    onChange={e => setFormData({...formData, gender: e.target.value})}
                  />
                  <span className="font-cinzel text-xs">Maiden</span>
                </label>
              </div>
            </>
          )}

          <div className="relative">
            <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-steel-gray" size={18} />
            <input
              type="email"
              placeholder="Email Address"
              required
              className="w-full pl-10 pr-4 py-2 bg-white/50 border border-gold/20 focus:border-gold outline-none transition-all"
              value={formData.email}
              onChange={e => setFormData({...formData, email: e.target.value})}
            />
          </div>

          <div className="relative">
            <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-steel-gray" size={18} />
            <input
              type="password"
              placeholder="Secret Password"
              required
              className="w-full pl-10 pr-4 py-2 bg-white/50 border border-gold/20 focus:border-gold outline-none transition-all"
              value={formData.password}
              onChange={e => setFormData({...formData, password: e.target.value})}
            />
          </div>

          <button type="submit" className="w-full btn-knight py-3 text-lg">
            {isLogin ? 'UNSEAL' : 'ENLIST'}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button 
            onClick={() => setIsLogin(!isLogin)}
            className="text-steel-gray hover:text-royal-blue text-sm underline decoration-gold/30"
          >
            {isLogin ? "Don't have a title? Enlist here." : "Already a member? Enter the gates."}
          </button>
        </div>
      </motion.div>
    </div>
  );
};
