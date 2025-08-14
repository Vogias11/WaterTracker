// src/screens/TipsScreen.tsx
import React, { useState, useEffect, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ActivityIndicator, useColorScheme } from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { subscribe } from '../utils/eventEmitter';
import { lightColors, darkColors } from '../theme';

const TipsScreen = () => {
  const { session } = useAuth();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;

  const [tip, setTip] = useState<string>("Stay hydrated! Drink water throughout the day to maintain optimal health.");
  const [loading, setLoading] = useState<boolean>(true);
  const [userStats, setUserStats] = useState<{ waterIntake: number; goal: number; streak: number } | null>(null);

  // Load initial data when component mounts
  useEffect(() => {
    loadUserStats();
    
    // Subscribe to water intake changes
    const unsubscribe = subscribe('waterIntakeChanged', (data) => {
      loadUserStats();
    });

    return () => {
      unsubscribe();
    };
  }, [session]);

  // Also refresh when screen comes into focus
  useFocusEffect(
    useCallback(() => {
      loadUserStats();
    }, [session])
  );

  const loadUserStats = async () => {
    if (!session) {
      generateNewTip();
      setLoading(false);
      return;
    }

    try {
      // Get today's water intake
      const today = new Date().toISOString().split('T')[0];
      const { data: intakeData, error: intakeError } = await supabase
        .from('water_intake')
        .select('amount')
        .eq('user_id', session.user.id)
        .eq('date', today)
        .single();

      // Get user goal
      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('water_goal')
        .eq('id', session.user.id)
        .single();

      // Calculate streak (last 7 days with intake > 0)
      const sevenDaysAgo = new Date();
      sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 6);
      
      const { data: streakData, error: streakError } = await supabase
        .from('water_intake')
        .select('date, amount')
        .eq('user_id', session.user.id)
        .gte('date', sevenDaysAgo.toISOString().split('T')[0])
        .gt('amount', 0);

      let streak = 0;
      if (streakData) {
        // Simple streak calculation - count consecutive days
        streak = streakData.length;
      }

      const stats = {
        waterIntake: intakeData?.amount || 0,
        goal: profileData?.water_goal || 2000,
        streak: streak
      };

      setUserStats(stats);
      generateNewTip(stats); // Generate tip with current stats
    } catch (error) {
      console.error('Error loading user stats:', error);
      generateNewTip(); // Generate tip without stats on error
    } finally {
      setLoading(false);
    }
  };

  const getSmartTip = (stats?: { waterIntake: number; goal: number; streak: number }) => {
    const tips = [
      // General hydration tips
      "Start your day with a glass of water to kickstart your metabolism!",
      "Carry a water bottle with you to drink throughout the day.",
      "Set hourly reminders to drink water and stay hydrated.",
      "Add a slice of lemon or cucumber to your water for extra flavor.",
      "Drink water before each meal to aid digestion.",
      "Small sips throughout the day are better than large amounts at once.",
      "Proper hydration improves focus and cognitive function.",
      "Your body is 60% water - keep it flowing!",
      "Hydration helps transport nutrients and oxygen to your cells.",
      "You're doing great! Keep building that healthy habit.",
      "Consistency is key - you're building a lifelong healthy habit.",
      "Every sip counts toward your health and wellness goals.",
      "Try drinking a glass of water whenever you feel hungry - you might be thirsty instead!",
      "Cold water can help boost your metabolism slightly.",
      "Flavored water can make hydration more enjoyable.",
      "Track your water intake to build healthy hydration habits.",
      "Drink water after exercise to replenish lost fluids.",
      "Herbal teas count toward your daily hydration goals.",
      "Water helps regulate body temperature.",
      "Adequate hydration supports kidney function.",
      // Additional hydration tips
      "Start each meal with a glass of water to help control appetite.",
      "Infuse water with berries or herbs for a tasty twist.",
      "Drink a glass of water first thing after waking up.",
      "Keep a water bottle at your desk to encourage frequent sips.",
      "Set hydration goals and reward yourself for meeting them.",
      "Drink water before, during, and after physical activity.",
      "Use a straw to drink more water easily throughout the day.",
      "Cold water can be refreshing and help you stay alert.",
      "Remember that fruits and vegetables contribute to hydration.",
      "Sparkling water counts too, just watch added sugars.",
      "Make it a habit to drink water while watching TV or reading.",
      "Carry a refillable bottle to reduce plastic waste and stay hydrated.",
      "Hydration can improve your skin’s appearance and elasticity.",
      "Drink water during long trips or flights to prevent dehydration.",
      "Water helps lubricate joints and supports mobility.",
      "Try alternating water with other healthy drinks like coconut water.",
      "Keep a glass of water by your bedside to drink at night if needed.",
      "Warm water can help soothe digestion in the morning or evening.",
      "Hydration can reduce the likelihood of headaches and fatigue.",
      "Track your water intake using an app or journal for accountability.",
      "Add a splash of juice to your water for flavor without excess sugar.",
      "Stay hydrated during hot weather to prevent heat-related issues.",
      "Drink water with medications to improve absorption.",
      "Hydrate before taking a nap or going to bed to prevent nighttime thirst.",
      "Water supports circulation and helps maintain healthy blood pressure.",
      "Drinking water can help with detoxification and flushing out toxins.",
      "Use a marked water bottle to visually track daily intake.",
      "Remember that even mild dehydration can affect mood and energy.",
      "Drink a glass of water after caffeine or alcohol to counteract dehydration.",
      "Encourage family or friends to join you in daily hydration habits."

    ];

     if (stats) {
      const percentage = stats.goal > 0 ? (stats.waterIntake / stats.goal) * 100 : 0;
      
      if (percentage < 25) {
        tips.push("Getting started is the hardest part. You've got this!");
        tips.push("Aim for just one glass every hour - that's easily achievable!");
        tips.push("Even small amounts help. Every sip counts!");
      } else if (percentage < 50) {
        tips.push("You're halfway to building an amazing habit. Keep going!");
        tips.push("Halfway there! Your future self will thank you for this.");
        tips.push("Great progress! Keep building that momentum.");
      } else if (percentage < 75) {
        tips.push("You're on a roll! Keep up the great work.");
        tips.push("Three-quarters of the way! You're crushing your hydration goals.");
        tips.push("Excellent progress! You're becoming a hydration pro.");
      } else if (percentage < 100) {
        tips.push("Almost there! Just a bit more to reach your daily goal.");
        tips.push("So close to your goal! You're doing fantastic today.");
        tips.push("Final stretch! You've got this!");
      } else if (percentage >= 100) {
        tips.push("Goal achieved! You're officially hydrated today.");
        tips.push("Congratulations on reaching your goal! Time to celebrate!");
        tips.push("🏆 Goal crushed! You're a hydration champion!");
        tips.push("Amazing job! You've met your daily hydration target.");
      }

      if (stats.streak >= 7) {
        tips.push(`🔥 ${stats.streak}-day streak! You're a hydration champion!`);
        tips.push(`⭐ ${stats.streak} days strong! Your consistency is inspiring!`);
      } else if (stats.streak >= 3) {
        tips.push(`⚡ ${stats.streak}-day streak! Momentum is building!`);
        tips.push(`🚀 ${stats.streak} days in a row! You're on fire!`);
      }
    }

    return tips[Math.floor(Math.random() * tips.length)];
  };

  const generateNewTip = (stats = userStats) => {
    setLoading(true);
    setTimeout(() => {
      const newTip = getSmartTip(stats || undefined);
      setTip(newTip);
      setLoading(false);
    }, 300);
  };

  if (!session) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]}>Hydration Tips</Text>
        <View style={[styles.tipCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.tipText, { color: colors.text }]}>
            "Stay hydrated! Drink water throughout the day to maintain optimal health."
          </Text>
        </View>
        <TouchableOpacity
          style={[styles.generateButton, { backgroundColor: colors.buttonBackground }]}
          onPress={() => generateNewTip()}
        >
          <Text style={[styles.generateButtonText, { color: colors.buttonText }]}>Generate New Tip</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Hydration Tips</Text>
      
      <View style={[styles.tipCard, { backgroundColor: colors.card, borderColor: colors.border }]}>
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <Text style={[styles.tipText, { color: colors.text }]}>"{tip}"</Text>
        )}
      </View>

      <TouchableOpacity
        style={[styles.generateButton, { backgroundColor: colors.buttonBackground }]}
        onPress={() => generateNewTip()}
        disabled={loading}
      >
        {loading ? (
          <ActivityIndicator color={colors.buttonText} />
        ) : (
          <Text style={[styles.generateButtonText, { color: colors.buttonText }]}>Generate New Tip</Text>
        )}
      </TouchableOpacity>

      {userStats && (
        <View style={[styles.statsContainer, { backgroundColor: colors.card, borderColor: colors.border }]}>
          <Text style={[styles.statsTitle, { color: colors.text }]}>Your Stats</Text>
          <Text style={[styles.statText, { color: colors.textSecondary }]}>
            Today: {userStats.waterIntake}ml / {userStats.goal}ml
          </Text>
          <Text style={[styles.statText, { color: colors.textSecondary }]}>
            Current Streak: {userStats.streak} days
          </Text>
          <Text style={[styles.statText, { color: colors.textSecondary }]}>
            Progress: {userStats.goal > 0 ? Math.round((userStats.waterIntake / userStats.goal) * 100) : 0}%
          </Text>
        </View>
      )}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  tipCard: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 20,
    marginBottom: 20,
    minHeight: 120,
    justifyContent: 'center',
  },
  tipText: {
    fontSize: 16,
    lineHeight: 24,
    textAlign: 'center',
    fontStyle: 'italic',
  },
  generateButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 10,
  },
  refreshButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 20,
  },
  generateButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  refreshButtonText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  statsContainer: {
    borderWidth: 1,
    borderRadius: 10,
    padding: 15,
  },
  statsTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  statText: {
    fontSize: 14,
    marginBottom: 5,
  },
});

export default TipsScreen;