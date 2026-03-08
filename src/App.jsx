import React, { useState, useEffect, useRef } from 'react';
import { 
  Gamepad2, 
  Video, 
  Search, 
  Maximize2, 
  ChevronLeft, 
  Upload, 
  Sparkles, 
  Play, 
  Loader2,
  ExternalLink,
  Info
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { GoogleGenAI } from "@google/genai";
import gamesData from './games.json';

export default function App() {
  const [activeTab, setActiveTab] = useState('games');
  const [selectedGame, setSelectedGame] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  
  // Veo State
  const [selectedImage, setSelectedImage] = useState(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState(null);
  const [generationStatus, setGenerationStatus] = useState('');
  const [hasApiKey, setHasApiKey] = useState(false);

  useEffect(() => {
    const checkKey = async () => {
      if (window.aistudio?.hasSelectedApiKey) {
        const hasKey = await window.aistudio.hasSelectedApiKey();
        setHasApiKey(hasKey);
      }
    };
    checkKey();
  }, []);

  const handleOpenKeyDialog = async () => {
    if (window.aistudio?.openSelectKey) {
      await window.aistudio.openSelectKey();
      setHasApiKey(true);
    }
  };

  const filteredGames = gamesData.filter(game => 
    game.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    game.description.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const handleImageUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setSelectedImage(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const generateVideo = async () => {
    if (!selectedImage) return;
    
    setIsGenerating(true);
    setGenerationStatus('Initializing Veo engine...');
    
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });
      const base64Data = selectedImage.split(',')[1];
      
      setGenerationStatus('Uploading frame to Veo...');
      let operation = await ai.models.generateVideos({
        model: 'veo-3.1-fast-generate-preview',
        prompt: 'Cinematic animation of this scene, smooth motion, high detail',
        image: {
          imageBytes: base64Data,
          mimeType: 'image/png',
        },
        config: {
          numberOfVideos: 1,
          resolution: '720p',
          aspectRatio: '16:9'
        }
      });

      setGenerationStatus('Generating video (this may take a few minutes)...');
      
      while (!operation.done) {
        await new Promise(resolve => setTimeout(resolve, 10000));
        operation = await ai.operations.getVideosOperation({ operation: operation });
      }

      const downloadLink = operation.response?.generatedVideos?.[0]?.video?.uri;
      if (downloadLink) {
        const response = await fetch(downloadLink, {
          method: 'GET',
          headers: {
            'x-goog-api-key': process.env.GEMINI_API_KEY,
          },
        });
        const blob = await response.blob();
        setGeneratedVideoUrl(URL.createObjectURL(blob));
      }
    } catch (error) {
      console.error('Generation failed:', error);
      if (error.message?.includes('Requested entity was not found')) {
        setHasApiKey(false);
      }
      setGenerationStatus('Error: ' + (error.message || 'Failed to generate video'));
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="min-h-screen bg-paper text-white font-sans selection:bg-neon-green selection:text-deep-black">
      {/* Navigation */}
      <nav className="border-b-2 border-neon-blue/30 px-6 py-4 flex items-center justify-between sticky top-0 bg-paper/90 backdrop-blur-md z-50">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 vibrant-gradient flex items-center justify-center border-2 border-white shadow-[4px_4px_0px_0px_rgba(0,240,255,0.3)]">
            <Gamepad2 className="text-deep-black w-6 h-6" />
          </div>
          <h1 className="text-xl font-bold tracking-tighter uppercase italic font-serif text-white">Nexus Games</h1>
        </div>
        
        <div className="flex items-center gap-2">
          <button 
            onClick={() => { setActiveTab('games'); setSelectedGame(null); }}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-widest transition-all border-2 border-white shadow-[2px_2px_0px_0px_rgba(255,255,255,0.2)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] ${activeTab === 'games' ? 'bg-neon-green text-deep-black' : 'bg-transparent text-white hover:bg-white/10'}`}
          >
            Games
          </button>
          <button 
            onClick={() => setActiveTab('lab')}
            className={`px-4 py-2 text-xs font-bold uppercase tracking-widest transition-all flex items-center gap-2 border-2 border-white shadow-[2px_2px_0px_0px_rgba(255,255,255,0.2)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] ${activeTab === 'lab' ? 'bg-neon-pink text-white' : 'bg-transparent text-white hover:bg-white/10'}`}
          >
            <Sparkles size={14} />
            Creative Lab
          </button>
        </div>
      </nav>

      <main className="p-6 max-w-7xl mx-auto">
        {activeTab === 'games' ? (
          <AnimatePresence mode="wait">
            {!selectedGame ? (
              <motion.div 
                key="grid"
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
              >
                {/* Search & Stats */}
                <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-12 border-b-2 border-white/10 pb-8">
                  <div>
                    <p className="text-[10px] uppercase tracking-[0.3em] text-neon-orange font-bold mb-2 font-mono">Directory / All Games</p>
                    <h2 className="text-5xl font-serif italic leading-none text-white">The Collection</h2>
                  </div>
                  <div className="relative w-full md:w-80">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-white/40" />
                    <input 
                      type="text"
                      placeholder="SEARCH DATABASE..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="w-full bg-white/5 border-2 border-white/20 py-3 pl-10 pr-4 text-xs font-mono text-white focus:outline-none focus:ring-4 focus:ring-neon-blue/20 transition-all shadow-[4px_4px_0px_0px_rgba(255,255,255,0.1)]"
                    />
                  </div>
                </div>

                {/* Games Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {filteredGames.map((game, idx) => {
                    const colors = ['bg-neon-green', 'bg-neon-pink', 'bg-neon-blue', 'bg-neon-orange'];
                    const accentColor = colors[idx % colors.length];
                    
                    return (
                      <motion.div 
                        key={game.id}
                        whileHover={{ y: -8, shadow: '8px 8px 0px 0px rgba(0,240,255,0.2)' }}
                        onClick={() => setSelectedGame(game)}
                        className="bg-card-bg p-6 cursor-pointer group transition-all border-2 border-white/10 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.05)] flex flex-col h-full"
                      >
                        <div className="aspect-video overflow-hidden mb-6 border-2 border-white/10 relative">
                          <img 
                            src={game.thumbnail} 
                            alt={game.title}
                            className="w-full h-full object-cover grayscale group-hover:grayscale-0 transition-all duration-500 scale-105 group-hover:scale-100"
                            referrerPolicy="no-referrer"
                          />
                          <div className={`absolute inset-0 ${accentColor}/40 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center`}>
                            <Play className="w-12 h-12 fill-white text-white" />
                          </div>
                        </div>
                        <div className="flex justify-between items-start mb-2">
                          <h3 className="text-2xl font-serif italic text-white">{game.title}</h3>
                          <span className={`text-[10px] font-mono border-2 border-deep-black px-2 py-0.5 uppercase text-deep-black ${accentColor}`}>v1.0</span>
                        </div>
                        <p className="text-sm text-white/60 line-clamp-2 mb-6 font-sans leading-relaxed">
                          {game.description}
                        </p>
                        <div className="mt-auto pt-4 border-t-2 border-white/5 flex items-center justify-between">
                          <span className="text-[10px] font-mono uppercase tracking-widest font-bold text-white/40">Launch Protocol</span>
                          <Maximize2 size={14} className="text-white/40" />
                        </div>
                      </motion.div>
                    );
                  })}
                </div>
              </motion.div>
            ) : (
              <motion.div 
                key="player"
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                className="flex flex-col h-[calc(100vh-160px)]"
              >
                <div className="flex items-center justify-between mb-4">
                  <button 
                    onClick={() => setSelectedGame(null)}
                    className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-white/60 hover:text-neon-pink transition-colors"
                  >
                    <ChevronLeft size={16} />
                    Back to Database
                  </button>
                  <div className="flex items-center gap-4">
                    <h2 className="text-xl font-serif italic text-white">{selectedGame.title}</h2>
                    <div className="h-1 w-12 vibrant-gradient" />
                    <span className="text-[10px] font-mono uppercase text-neon-orange font-bold">Active Session</span>
                  </div>
                </div>
                
                <div className="flex-1 bg-black border-4 border-white/10 shadow-[8px_8px_0px_0px_rgba(0,240,255,0.1)] relative overflow-hidden group">
                  <iframe 
                    src={selectedGame.url} 
                    className="w-full h-full border-none"
                    title={selectedGame.title}
                    allowFullScreen
                  />
                  <div className="absolute bottom-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity">
                    <a 
                      href={selectedGame.url} 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="bg-neon-green text-deep-black p-2 border-2 border-deep-black shadow-[4px_4px_0px_0px_rgba(10,10,10,1)] flex items-center gap-2 text-[10px] font-bold uppercase active:shadow-none active:translate-x-[2px] active:translate-y-[2px]"
                    >
                      <ExternalLink size={12} />
                      Open Original
                    </a>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        ) : (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="max-w-4xl mx-auto"
          >
            <div className="mb-12 border-b-2 border-white/10 pb-8">
              <p className="text-[10px] uppercase tracking-[0.3em] text-neon-pink font-bold mb-2 font-mono">Experimental / Veo Engine</p>
              <h2 className="text-5xl font-serif italic leading-none text-white">Creative Lab</h2>
              <p className="mt-4 text-sm text-white/60 max-w-xl leading-relaxed">
                Transform static frames into cinematic motion using the Veo 3.1 Fast engine. 
                Upload a scene to begin the generation process.
              </p>
            </div>

            {!hasApiKey ? (
              <div className="border-4 border-dashed border-white/20 p-12 text-center bg-white/5 shadow-[8px_8px_0px_0px_rgba(255,255,255,0.05)]">
                <Info className="mx-auto mb-4 text-neon-pink" size={40} />
                <h3 className="text-xl font-serif italic mb-4 text-white">API Key Required</h3>
                <p className="text-sm text-white/60 mb-8 max-w-md mx-auto">
                  To use the Creative Lab, you must select a paid Gemini API key. 
                  Visit <a href="https://ai.google.dev/gemini-api/docs/billing" target="_blank" className="underline text-neon-blue">billing docs</a> for more info.
                </p>
                <button 
                  onClick={handleOpenKeyDialog}
                  className="bg-white text-deep-black px-8 py-4 text-xs font-bold uppercase tracking-[0.2em] hover:bg-neon-pink hover:text-white transition-all border-2 border-white shadow-[4px_4px_0px_0px_rgba(255,255,255,0.1)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]"
                >
                  Configure API Key
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-12">
                <div className="space-y-8">
                  <div className="border-2 border-white/10 p-1 bg-white/5 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.05)]">
                    <div className="aspect-video bg-paper flex items-center justify-center relative overflow-hidden border border-white/10">
                      {selectedImage ? (
                        <img src={selectedImage} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <div className="text-center p-8">
                          <Upload className="mx-auto mb-4 text-white/20" size={32} />
                          <p className="text-[10px] font-mono uppercase text-white/20">No Image Selected</p>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex flex-col gap-4">
                    <label className="cursor-pointer bg-white/5 border-2 border-white/20 px-6 py-4 text-center text-xs font-bold uppercase tracking-widest text-white hover:bg-neon-blue hover:text-deep-black transition-all shadow-[4px_4px_0px_0px_rgba(255,255,255,0.1)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px]">
                      {selectedImage ? 'Change Image' : 'Upload Reference Frame'}
                      <input type="file" accept="image/*" className="hidden" onChange={handleImageUpload} />
                    </label>
                    
                    <button 
                      disabled={!selectedImage || isGenerating}
                      onClick={generateVideo}
                      className="bg-white text-deep-black px-6 py-4 text-xs font-bold uppercase tracking-widest disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center gap-3 border-2 border-white shadow-[4px_4px_0px_0px_rgba(255,255,255,0.1)] active:shadow-none active:translate-x-[2px] active:translate-y-[2px] hover:bg-neon-green transition-all"
                    >
                      {isGenerating ? (
                        <>
                          <Loader2 className="animate-spin" size={16} />
                          Processing...
                        </>
                      ) : (
                        <>
                          <Sparkles size={16} />
                          Animate with Veo
                        </>
                      )}
                    </button>
                  </div>

                  {isGenerating && (
                    <div className="p-4 bg-white/5 text-white font-mono text-[10px] uppercase tracking-widest border-2 border-neon-green/50">
                      <div className="flex justify-between mb-2">
                        <span>Status</span>
                        <span className="text-neon-green animate-pulse">Active</span>
                      </div>
                      <p className="text-white/60">{generationStatus}</p>
                    </div>
                  )}
                </div>

                <div className="space-y-6">
                  <div className="border-2 border-white/10 p-1 bg-white/5 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.05)]">
                    <div className="aspect-video bg-black flex items-center justify-center relative">
                      {generatedVideoUrl ? (
                        <video 
                          src={generatedVideoUrl} 
                          controls 
                          autoPlay 
                          loop 
                          className="w-full h-full"
                        />
                      ) : (
                        <div className="text-center p-8 text-white/20">
                          <Video className="mx-auto mb-4" size={32} />
                          <p className="text-[10px] font-mono uppercase">Output Terminal</p>
                        </div>
                      )}
                    </div>
                  </div>
                  
                  <div className="p-6 border-2 border-white/10 bg-white/5 shadow-[4px_4px_0px_0px_rgba(255,255,255,0.05)]">
                    <h4 className="text-xs font-bold uppercase tracking-widest mb-4 flex items-center gap-2 text-neon-pink">
                      <Info size={14} />
                      Engine Specs
                    </h4>
                    <ul className="space-y-2 text-[10px] font-mono uppercase text-white/40">
                      <li>• Model: Veo 3.1 Fast</li>
                      <li>• Resolution: 720p (HD)</li>
                      <li>• Aspect Ratio: 16:9</li>
                      <li>• Duration: ~5-7 Seconds</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-20 border-t-2 border-white/10 p-8 flex flex-col md:flex-row justify-between items-center gap-6 bg-paper">
        <div className="flex items-center gap-4">
          <span className="text-[10px] font-mono uppercase tracking-widest text-white/40">© 2026 Nexus Systems</span>
          <div className="h-1 w-8 vibrant-gradient" />
          <span className="text-[10px] font-mono uppercase tracking-widest text-neon-blue font-bold">Unblocked Access</span>
        </div>
        <div className="flex gap-8">
          <a href="#" className="text-[10px] font-bold uppercase tracking-widest text-white/60 hover:text-neon-pink transition-colors">Terms</a>
          <a href="#" className="text-[10px] font-bold uppercase tracking-widest text-white/60 hover:text-neon-pink transition-colors">Privacy</a>
          <a href="#" className="text-[10px] font-bold uppercase tracking-widest text-white/60 hover:text-neon-pink transition-colors">Contact</a>
        </div>
      </footer>
    </div>
  );
}
