import React, { useState, useEffect, useCallback } from 'react';
import { useAuth } from './hooks/useAuth';
import { generateShortsFromVideo } from './services/geminiService';
import { Header } from './components/Header';
import { FileUpload } from './components/FileUpload';
import { VideoPlayer } from './components/VideoPlayer';
import { Loader } from './components/Loader';
import { Icon } from './components/Icon';
import { SubscriptionPage } from './components/SubscriptionPage';
import { PrivacyPolicyPage } from './components/PrivacyPolicyPage';
import { AuthPage } from './components/AuthPage';
import { AccountPage } from './components/AccountPage';

const FREE_LIMIT = 3;

type Page = 'main' | 'subscribe' | 'privacy' | 'login' | 'signup' | 'account';

export default function App() {
  const { user, loading: authLoading, signUp, logIn, logOut, incrementUsage } = useAuth();
  
  const [originalVideo, setOriginalVideo] = useState<File | null>(null);
  const [originalVideoUrl, setOriginalVideoUrl] = useState<string | null>(null);
  const [generatedVideoUrl, setGeneratedVideoUrl] = useState<string | null>(null);
  
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState('');
  const [error, setError] = useState<string | null>(null);
  
  const [page, setPage] = useState<Page>('main');

  useEffect(() => {
    if (originalVideo) {
      const url = URL.createObjectURL(originalVideo);
      setOriginalVideoUrl(url);
      return () => URL.revokeObjectURL(url);
    }
  }, [originalVideo]);

  const handleProgressUpdate = useCallback((message: string) => {
    setLoadingMessage(message);
  }, []);
  
  const handlePageNavigation = (targetPage: Page) => {
    setError(null);
    setPage(targetPage);
  }

  const handleFileSelect = (file: File) => {
    if (!user) {
        handlePageNavigation('login');
        return;
    }
    if (user.usageCount >= FREE_LIMIT && !user.isSubscribed) {
      handlePageNavigation('subscribe');
      return;
    }
    setError(null);
    setGeneratedVideoUrl(null);
    setOriginalVideo(file);
    handleGenerateShorts(file);
  };

  const handleGenerateShorts = async (file: File) => {
    setIsLoading(true);
    setLoadingMessage('Preparing your video...');
    try {
      const shortsUrl = await generateShortsFromVideo(file, handleProgressUpdate);
      setGeneratedVideoUrl(shortsUrl);
      if (user && !user.isSubscribed) {
        incrementUsage();
      }
    } catch (err: any) {
      setError(err.message || 'An unknown error occurred.');
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };
  
  const resetMainPage = () => {
    setOriginalVideo(null);
    setOriginalVideoUrl(null);
    setGeneratedVideoUrl(null);
    setError(null);
    if (page !== 'main') handlePageNavigation('main');
  }

  const canUpload = !isLoading && user && (user.isSubscribed || user.usageCount < FREE_LIMIT);

  const renderMainPage = () => (
    <>
      {!originalVideo && !isLoading && (
        <div className="w-full text-center animate-fade-in">
          <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-white mb-3">
            Turn Any Video into a Viral <span className="text-indigo-400">Short</span>
          </h2>
          <p className="max-w-3xl mx-auto text-lg md:text-xl text-gray-400 mb-10">
            {user ? "Our AI analyzes your video, finds the best moment, and regenerates it into a perfect short." : "Sign up for free to turn your videos into viral shorts. Get 3 free generations!"}
          </p>
          {user ? (
              <FileUpload onFileSelect={handleFileSelect} disabled={!canUpload} />
          ) : (
             <div className="flex justify-center gap-4">
                <button onClick={() => handlePageNavigation('login')} className="px-6 py-3 bg-gray-700 hover:bg-gray-600 rounded-lg font-semibold transition-colors">Login</button>
                <button onClick={() => handlePageNavigation('signup')} className="px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-semibold transition-colors">Sign Up for Free</button>
             </div>
          )}
        </div>
      )}

      {isLoading && <Loader message={loadingMessage} />}

      {error && (
          <div className="text-center p-6 bg-red-900/30 border border-red-500 rounded-xl max-w-lg mx-auto animate-fade-in">
              <h3 className="text-xl font-bold text-red-400">Generation Failed</h3>
              <p className="mt-2 text-red-300">{error}</p>
              <button onClick={resetMainPage} className="mt-4 px-4 py-2 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-semibold transition-colors">
                  Try Again
              </button>
          </div>
      )}

      {!isLoading && !error && originalVideoUrl && (
        <div className="w-full flex flex-col items-center gap-10 animate-fade-in">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-12 w-full max-w-6xl items-start">
            <VideoPlayer src={originalVideoUrl} title="Your Original Video" />
            <div className="flex justify-center w-full">
              {generatedVideoUrl ? (
                <VideoPlayer src={generatedVideoUrl} title="AI Generated Short" isShorts={true} />
              ) : (
                <div className="aspect-[9/16] w-full max-w-[300px] bg-gray-800 rounded-xl flex items-center justify-center p-4 text-center border border-dashed border-gray-600">
                  <p className="text-gray-400">Your AI Short will appear here...</p>
                </div>
              )}
            </div>
          </div>
           <button onClick={resetMainPage} className="mt-4 px-6 py-3 bg-indigo-600 hover:bg-indigo-500 rounded-lg font-semibold transition-colors flex items-center gap-2">
              <Icon name="upload" className="w-5 h-5"/>
              Create Another Video
          </button>
        </div>
      )}
    </>
  );
  
  const renderPage = () => {
    if (authLoading) {
      return <Loader message="Authenticating..." />;
    }
    
    switch(page) {
      case 'login':
        return <AuthPage mode="login" onAuthSuccess={() => handlePageNavigation('main')} onSwitchMode={() => handlePageNavigation('signup')} />;
      case 'signup':
        return <AuthPage mode="signup" onAuthSuccess={() => handlePageNavigation('main')} onSwitchMode={() => handlePageNavigation('login')} />;
      case 'account':
        return <AccountPage onBack={() => handlePageNavigation('main')} onNavigateToSubscription={() => handlePageNavigation('subscribe')} />;
      case 'subscribe':
        return <SubscriptionPage onBack={() => handlePageNavigation(user ? 'account' : 'main')} />;
      case 'privacy':
        return <PrivacyPolicyPage onBack={() => handlePageNavigation('main')} />;
      case 'main':
      default:
        return renderMainPage();
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 to-indigo-900/50 flex flex-col">
      <Header 
        user={user}
        limit={FREE_LIMIT} 
        onSetPage={(p) => handlePageNavigation(p)} 
      />
      <main className="flex-grow container mx-auto p-4 md:p-8 flex flex-col items-center justify-center">
        {renderPage()}
      </main>

      {page === 'main' && (
        <footer className="w-full text-center p-4 text-gray-500">
          <button onClick={() => handlePageNavigation('privacy')} className="text-sm hover:text-gray-300 transition-colors hover:underline">
              Privacy Policy
          </button>
        </footer>
      )}
    </div>
  );
}