// src/theme.ts
export const lightColors = {
  primary: '#00b894',
  secondary: '#6c5ce7',
  background: '#ffffff',
  card: '#ffffff',
  text: '#000000',
  textSecondary: '#666666',
  border: '#dddddd',
  progressBarBackground: '#e0e0e0',
  progressBarFill: '#00b894',
  buttonBackground: '#00b894',
  buttonText: '#ffffff',
  modalBackground: '#ffffff',
  modalOverlay: 'rgba(0, 0, 0, 0.5)',
  danger: '#ff7675',
};

export const darkColors = {
  primary: '#00b894',
  secondary: '#6c5ce7',
  background: '#121212',
  card: '#1e1e1e',
  text: '#ffffff',
  textSecondary: '#bbbbbb',
  border: '#333333',
  progressBarBackground: '#333333',
  progressBarFill: '#00b894',
  buttonBackground: '#00b894',
  buttonText: '#ffffff',
  modalBackground: '#1e1e1e',
  modalOverlay: 'rgba(0, 0, 0, 0.8)',
  danger: '#ff7675',
};

export type Colors = typeof lightColors | typeof darkColors;