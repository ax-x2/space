import { useEffect } from 'react';
import { useStore, initializeWorkspacePersistence } from './store/useStore';
import Dashboard from './components/Dashboard';
import BoardView from './components/BoardView';

export default function App() {
  const currentBoardId = useStore((state) => state.currentBoardId);
  const theme = useStore((state) => state.theme);
  const backgroundColor = useStore((state) => state.backgroundColor);
  const isHydrated = useStore((state) => state.isHydrated);

  useEffect(() => {
    void initializeWorkspacePersistence();
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.dataset.theme = theme;
  }, [theme]);

  if (!isHydrated) {
    return (
      <div
        className="flex h-screen w-full items-center justify-center bg-neutral-50 text-neutral-700 dark:bg-neutral-950 dark:text-neutral-200"
        style={{ backgroundColor }}
      >
        Loading workspace...
      </div>
    );
  }

  return (
    <div 
      className={`w-full h-screen overflow-hidden font-sans ${theme === 'dark' ? 'text-white' : 'text-neutral-900'}`}
      style={{ backgroundColor }}
    >
      {currentBoardId ? <BoardView /> : <Dashboard />}
    </div>
  );
}
