import { useState, useEffect, useCallback } from 'react';
import { getModulesForChapter } from '@/content/registry';

const PROGRESS_KEY = 'drl-progress';

export function getProgress(): Record<string, boolean> {
  try {
    const data = localStorage.getItem(PROGRESS_KEY);
    return data ? JSON.parse(data) : {};
  } catch {
    return {};
  }
}

export function isModuleComplete(moduleId: string): boolean {
  return !!getProgress()[moduleId];
}

export function setModuleComplete(moduleId: string, done: boolean) {
  const progress = getProgress();
  if (done) {
    progress[moduleId] = true;
  } else {
    delete progress[moduleId];
  }
  localStorage.setItem(PROGRESS_KEY, JSON.stringify(progress));
  window.dispatchEvent(new Event('drl-progress-updated'));
}

export function getChapterProgress(chapterId: string) {
  const modules = getModulesForChapter(chapterId);
  const progress = getProgress();
  const completed = modules.filter(m => progress[m.id]).length;
  return { completed, total: modules.length };
}

export function useProgress() {
  const [progress, setProgress] = useState<Record<string, boolean>>(getProgress());

  const updateProgress = useCallback(() => {
    setProgress(getProgress());
  }, []);

  useEffect(() => {
    window.addEventListener('drl-progress-updated', updateProgress);
    window.addEventListener('storage', (e) => {
      if (e.key === PROGRESS_KEY) {
        updateProgress();
      }
    });
    return () => {
      window.removeEventListener('drl-progress-updated', updateProgress);
      window.removeEventListener('storage', updateProgress);
    };
  }, [updateProgress]);

  return {
    progress,
    isComplete: (moduleId: string) => !!progress[moduleId],
    setComplete: setModuleComplete,
    getChapterProgress: (chapterId: string) => {
      const modules = getModulesForChapter(chapterId);
      const completed = modules.filter(m => progress[m.id]).length;
      return { completed, total: modules.length };
    }
  };
}
