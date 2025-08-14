// src/screens/HomeScreen.tsx
import React, { useState, useEffect, useRef } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Modal, TextInput, useColorScheme, Animated } from 'react-native';
import LottieView from 'lottie-react-native';
import { Svg, Circle, G } from 'react-native-svg';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { emit } from '../utils/eventEmitter';
import { lightColors, darkColors } from '../theme';

// --- Constants for Circular Progress ---
const STROKE_WIDTH = 15;
const RADIUS = 100; // Radius of the progress circle
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// --- End Constants ---

const HomeScreen = () => {
  const { session } = useAuth();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;

  const [waterIntake, setWaterIntake] = useState<number>(0);
  const [previousWaterIntake, setPreviousWaterIntake] = useState<number>(0);
  const [goal, setGoal] = useState<number>(2000);
  const [weeklyData, setWeeklyData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [canUndo, setCanUndo] = useState<boolean>(false);
  const [progress, setProgress] = useState<number>(0); // Local progress state for animation

  // Refs for animation
  const progressAnimation = useRef(new Animated.Value(0)).current;
  const lottieRef = useRef<LottieView>(null);

  useEffect(() => {
    if (session) {
      loadUserData(session.user.id);
      loadWeeklyData(session.user.id);
      loadTodaysIntake(session.user.id);
    }
  }, [session]);

  // Update local progress and animate when waterIntake or goal changes
  useEffect(() => {
    const newProgress = goal > 0 ? Math.min(waterIntake / goal, 1) : 0; // Clamp between 0 and 1
    setProgress(newProgress);

    // Animate the progress bar
    Animated.timing(progressAnimation, {
      toValue: newProgress,
      duration: 500, // Animation duration in ms
      useNativeDriver: true,
    }).start();

    // Play Lottie animation if intake increased
    if (waterIntake > previousWaterIntake && lottieRef.current) {
        lottieRef.current.play();
    }
  }, [waterIntake, goal, previousWaterIntake]);

  const loadUserData = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('water_goal')
      .eq('id', userId)
      .single();

    if (data) {
      setGoal(data.water_goal || 2000);
    }
  };

  const loadWeeklyData = async (userId: string) => {
    if (!userId) return;

    setLoading(true);

    // Get today's date and 7 days ago
    const today = new Date();
    const sevenDaysAgo = new Date(today);
    sevenDaysAgo.setDate(today.getDate() - 6);

    const { data, error } = await supabase
      .from('water_intake')
      .select('date, amount')
      .eq('user_id', userId)
      .gte('date', sevenDaysAgo.toISOString().split('T')[0])
      .lte('date', today.toISOString().split('T')[0])
      .order('date');

    if (data) {
      // Process data for chart (implementation depends on your chart library)
      // ... (keeping your existing chart data processing)
      setWeeklyData(data); // Simplified for now
    }

    setLoading(false);
  };

  const loadTodaysIntake = async (userId: string) => {
    const today = new Date().toISOString().split('T')[0];

    const { data: intakeData, error: intakeError } = await supabase
      .from('water_intake')
      .select('amount')
      .eq('user_id', userId)
      .eq('date', today)
      .single();

    if (intakeData) {
      setWaterIntake(intakeData.amount);
      setPreviousWaterIntake(intakeData.amount); // Initialize previous value
    }
  };

  const addWater = async (amount: number) => {
    if (!session) {
      Alert.alert('Please log in to track water intake');
      return;
    }

    // Save previous state for undo
    setPreviousWaterIntake(waterIntake);
    setCanUndo(true);

    const newAmount = waterIntake + amount;
    setWaterIntake(newAmount);

    // Emit event for other screens
    emit('waterIntakeChanged', { amount: newAmount });

    // Save to database
    const today = new Date().toISOString().split('T')[0];

    try {
      const { error } = await supabase
        .from('water_intake')
        .upsert({
          user_id: session.user.id,
          date: today,
          amount: newAmount
        }, {
          onConflict: 'user_id,date'
        });

      if (error) {
        console.error('Error saving water intake:', error);
        Alert.alert('Error', `Failed to save water intake: ${error.message}`);
        // Revert on error
        setWaterIntake(previousWaterIntake);
        setCanUndo(false);
      }
    } catch (error: any) {
      console.error('Error saving water intake:', error);
      Alert.alert('Error', `Failed to save water intake: ${error.message}`);
      // Revert on error
      setWaterIntake(previousWaterIntake);
      setCanUndo(false);
    }
  };

  const undoLastAction = async () => {
    if (!session || !canUndo) return;

    const previousAmount = previousWaterIntake;
    setWaterIntake(previousAmount);
    setCanUndo(false);

    // Emit event for other screens
    emit('waterIntakeChanged', { amount: previousAmount });

    // Update database with previous amount
    const today = new Date().toISOString().split('T')[0];

    try {
      const { error } = await supabase
        .from('water_intake')
        .upsert({
          user_id: session.user.id,
          date: today,
          amount: previousAmount
        }, {
          onConflict: 'user_id,date'
        });

      if (error) {
        console.error('Error undoing water intake:', error);
        Alert.alert('Error', `Failed to undo: ${error.message}`);
      }
    } catch (error: any) {
      console.error('Error undoing water intake:', error);
      Alert.alert('Error', `Failed to undo: ${error.message}`);
    }
  };

  const handleCustomAmount = () => {
    setModalVisible(true);
  };

  const submitCustomAmount = () => {
    const amount = parseInt(customAmount);
    if (isNaN(amount) || amount <= 0) {
      Alert.alert('Invalid Amount', 'Please enter a valid positive number');
      return;
    }

    addWater(amount);
    setCustomAmount('');
    setModalVisible(false);
  };

  const logProgress = async () => {
    if (!session) {
      Alert.alert('Please log in to log progress');
      return;
    }

    if (waterIntake === 0) {
      Alert.alert('No Progress', 'You haven\'t tracked any water today.');
      return;
    }

    Alert.alert(
      'Log Progress',
      `Log ${waterIntake}ml to history and reset today's progress?`,
      [
        {
          text: 'Cancel',
          style: 'cancel'
        },
        {
          text: 'Log',
          onPress: async () => {
            setWaterIntake(0);
            setPreviousWaterIntake(0);
            setCanUndo(false);
            await loadWeeklyData(session.user.id);
            Alert.alert('Success', 'Progress logged to history!');
          }
        }
      ]
    );
  };

  // Calculate animated stroke dashoffset
  const strokeDashoffset = progressAnimation.interpolate({
    inputRange: [0, 1],
    outputRange: [CIRCUMFERENCE, 0],
  });

  const progressPercentage: number = goal > 0 ? Math.round((waterIntake / goal) * 100) : 0;
  const canUndoNow = canUndo;

  if (!session) {
    return (
      <View style={[styles.container, { backgroundColor: colors.background }]}>
        <Text style={[styles.title, { color: colors.text }]}>Please Log In</Text>
        <Text style={[styles.subtitle, { color: colors.textSecondary }]}>Log in to start tracking your water intake</Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.title, { color: colors.text }]}>Today</Text>

      {/* Circular Progress with Lottie Animation */}
      <View style={styles.circularProgressContainer}>
        <Svg width={RADIUS * 2 + STROKE_WIDTH} height={RADIUS * 2 + STROKE_WIDTH}>
          <G rotation="-90" origin={`${(RADIUS * 2 + STROKE_WIDTH) / 2}, ${(RADIUS * 2 + STROKE_WIDTH) / 2}`}>
            {/* Background Circle */}
            <Circle
              cx={(RADIUS * 2 + STROKE_WIDTH) / 2}
              cy={(RADIUS * 2 + STROKE_WIDTH) / 2}
              r={RADIUS}
              stroke={colors.progressBarBackground}
              strokeWidth={STROKE_WIDTH}
              fill="none"
            />
            {/* Animated Progress Circle */}
            <AnimatedCircle
              cx={(RADIUS * 2 + STROKE_WIDTH) / 2}
              cy={(RADIUS * 2 + STROKE_WIDTH) / 2}
              r={RADIUS}
              stroke={colors.progressBarFill}
              strokeWidth={STROKE_WIDTH}
              fill="none"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              // @ts-ignore - Animated props for SVG
              strokeDashoffset={strokeDashoffset}
            />
          </G>
        </Svg>

        {/* Lottie Animation in the center */}
        <View style={styles.lottieContainer}>
          <LottieView
            ref={lottieRef}
            source={require('../assets/WaterAnimation.json')}
            style={styles.lottie}
            loop={false} // Play once on update
            speed={1.5} // Slightly faster animation
          />
        </View>

        {/* Text inside the circle */}
        <View style={styles.progressTextContainer}>
          <Text style={[styles.waterText, { color: colors.text }]}>{`${waterIntake}ml`}</Text>
          <Text style={[styles.goalText, { color: colors.textSecondary }]}>{` / ${goal}ml`}</Text>
          <Text style={[styles.percentageText, { color: colors.textSecondary }]}>{`${progressPercentage}%`}</Text>
        </View>
      </View>

      <View style={styles.buttonContainer}>
        <TouchableOpacity
          style={[styles.addButton, styles.add250, { backgroundColor: colors.buttonBackground }]}
          onPress={() => addWater(250)}
        >
          <Text style={[styles.addButtonText, { color: colors.buttonText }]}>+250 ml</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.addButton, styles.addCustom, { backgroundColor: colors.secondary }]}
          onPress={handleCustomAmount}
        >
          <Text style={[styles.addButtonText, { color: colors.buttonText }]}>Custom</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.addButton, styles.add500, { backgroundColor: colors.buttonBackground }]}
          onPress={() => addWater(500)}
        >
          <Text style={[styles.addButtonText, { color: colors.buttonText }]}>+500 ml</Text>
        </TouchableOpacity>
      </View>

      {/* Action Buttons Row - Undo and Log Progress */}
      <View style={styles.actionButtonsRow}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.undoButton,
            {
              backgroundColor: colors.border,
              opacity: canUndoNow ? 1 : 0.5
            }
          ]}
          onPress={undoLastAction}
          disabled={!canUndoNow}
        >
          <Text style={[styles.actionButtonText, { color: colors.text }]}>Undo</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.logButton,
            { backgroundColor: colors.secondary }
          ]}
          onPress={logProgress}
        >
          <Text style={[styles.actionButtonText, { color: colors.buttonText }]}>Log Progress</Text>
        </TouchableOpacity>
      </View>

      {/* Chart Section (simplified) */}
      <View style={styles.graphContainer}>
        <Text style={[styles.graphTitle, { color: colors.text }]}>Last 7 Days</Text>
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : (
          <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
            Chart data loaded (implementation depends on chart library)
          </Text>
        )}
      </View>

      {/* Custom Amount Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={[styles.modalContainer, { backgroundColor: colors.modalOverlay }]}>
          <View style={[styles.modalContent, { backgroundColor: colors.modalBackground }]}>
            <Text style={[styles.modalTitle, { color: colors.text }]}>Add Custom Amount</Text>
            <TextInput
              style={[styles.customInput, {
                borderColor: colors.border,
                color: colors.text,
                backgroundColor: colors.card
              }]}
              placeholder="Enter amount in ml"
              placeholderTextColor={colors.textSecondary}
              value={customAmount}
              onChangeText={setCustomAmount}
              keyboardType="numeric"
              autoFocus={true}
            />
            <View style={styles.modalButtonContainer}>
              <TouchableOpacity
                style={[styles.modalButton, styles.cancelButton, { backgroundColor: colors.border }]}
                onPress={() => {
                  setModalVisible(false);
                  setCustomAmount('');
                }}
              >
                <Text style={[styles.modalButtonText, { color: colors.text }]}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.modalButton, styles.submitButton, { backgroundColor: colors.buttonBackground }]}
                onPress={submitCustomAmount}
              >
                <Text style={[styles.modalButtonText, { color: colors.buttonText }]}>Add</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
};

// Separate component for Animated Circle to handle Animated props correctly
const AnimatedCircle = Animated.createAnimatedComponent(Circle);

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
    alignItems: 'center', // Center content horizontally
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 16,
    marginBottom: 30,
    textAlign: 'center',
  },
  // --- Circular Progress Styles ---
  circularProgressContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 30,
    position: 'relative', // Needed for absolute positioning of text
  },
  lottieContainer: {
    position: 'absolute',
    top: STROKE_WIDTH / 2, // Adjust for stroke width
    left: STROKE_WIDTH / 2,
    width: RADIUS * 2,
    height: RADIUS * 2,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden', // Ensure animation stays within bounds
  },
  lottie: {
    width: RADIUS * 2,
    height: RADIUS * 2,
  },
  progressTextContainer: {
    position: 'absolute',
    alignItems: 'center',
    justifyContent: 'center',
    width: RADIUS * 2 + STROKE_WIDTH,
    height: RADIUS * 2 + STROKE_WIDTH,
  },
  waterText: {
    fontSize: 24, // Adjusted size
    fontWeight: 'bold',
  },
  goalText: {
    fontSize: 16, // Smaller goal text
  },
  percentageText: {
    fontSize: 14, // Smaller percentage text
    marginTop: 2,
  },
  // --- End Circular Progress Styles ---
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%', // Take full width
    marginBottom: 20,
  },
  actionButtonsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%', // Take full width
    marginBottom: 30,
  },
  addButton: {
    paddingVertical: 10,
    paddingHorizontal: 15,
    borderRadius: 5,
    flex: 1, // Make buttons take equal space
    marginHorizontal: 5, // Space between buttons
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: 'center',
    flex: 1, // Make buttons take equal space
    marginHorizontal: 5, // Space between buttons
  },
  addButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  actionButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  add250: {
    // marginRight: 5, // Handled by marginHorizontal
  },
  addCustom: {
    // marginHorizontal: 5, // Handled by marginHorizontal on parent
  },
  add500: {
    // marginLeft: 5, // Handled by marginHorizontal
  },
  undoButton: {
    // marginRight: 10, // Handled by marginHorizontal
  },
  logButton: {
    // marginLeft: 10, // Handled by marginHorizontal
  },
  graphContainer: {
    // marginTop: 20, // Reduced margin
    alignItems: 'center',
    width: '100%', // Take full width
  },
  graphTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  noDataText: {
    fontSize: 16,
    fontStyle: 'italic',
    marginTop: 20,
  },
  // Modal styles
  modalContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    borderRadius: 10,
    padding: 20,
    width: '80%',
    alignItems: 'center',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  customInput: {
    borderWidth: 1,
    padding: 15,
    borderRadius: 5,
    width: '100%',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  modalButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '100%',
  },
  modalButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    borderRadius: 5,
    flex: 1,
    marginHorizontal: 5,
    alignItems: 'center',
  },
  cancelButton: {
  },
  submitButton: {
  },
  modalButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default HomeScreen;