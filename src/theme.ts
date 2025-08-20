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
  modalOverlay: 'rgba(0, 0, 0, 0.5)',
  modalBackground: '#ffffff',
  danger: '#ff7675',
  // Add any other colors you use
};

export const darkColors = {
  primary: '#00b894',
  secondary: '#6c5ce7',
  background: '#121212', // Dark background
  card: '#1e1e1e',        // Slightly lighter card
  text: '#ffffff',        // Light text
  textSecondary: '#bbbbbb', // Dimmer text
  border: '#333333',       // Darker border
  progressBarBackground: '#333333', // Darker progress bg
  progressBarFill: '#00b894', // Keep progress fill the same or adjust
  buttonBackground: '#00b894',
  buttonText: '#ffffff',
  modalOverlay: 'rgba(0, 0, 0, 0.8)', // Darker overlay
  modalBackground: '#1e1e1e', // Dark modal bg
  danger: '#ff7675',
  // Add any other colors you use, matching the light theme keys
};

export type Colors = typeof lightColors | typeof darkColors;