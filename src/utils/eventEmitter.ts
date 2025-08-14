// src/utils/eventEmitter.ts
type Listener = (...args: any[]) => void;
const listeners: { [key: string]: Listener[] } = {};

export const emit = (event: string, data?: any) => {
  if (listeners[event]) {
    listeners[event].forEach(listener => listener(data));
  }
};

export const subscribe = (event: string, listener: Listener) => {
  if (!listeners[event]) {
    listeners[event] = [];
  }
  listeners[event].push(listener);
  
  // Return unsubscribe function
  return () => {
    listeners[event] = listeners[event].filter(l => l !== listener);
  };
};