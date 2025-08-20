// src/screens/HomeScreen.tsx
import React, { useState, useEffect, useRef, useCallback } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, ActivityIndicator, Modal, TextInput, useColorScheme, Animated } from 'react-native';
import LottieView from 'lottie-react-native';
import { Svg, Circle, G } from 'react-native-svg';
import { BarChart } from 'react-native-chart-kit';
import { useFocusEffect } from '@react-navigation/native';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';
import { emit } from '../utils/eventEmitter';
import { lightColors, darkColors } from '../theme';



// --- Constants for Circular Progress ---
const STROKE_WIDTH = 15;
const RADIUS = 100; // Radius of the progress circle
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;
// --- End Constants ---

// --- Chart Configuration ---
const chartConfig = {
  backgroundColor: '#ffffff', // Will be overridden by theme
  backgroundGradientFrom: '#ffffff',
  backgroundGradientTo: '#ffffff',
  decimalPlaces: 0,
  color: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`, // Will be overridden by theme
  labelColor: (opacity = 1) => `rgba(0, 0, 0, ${opacity})`, // Will be overridden by theme
  style: {
    // borderRadius: 16, // Removed for a rectangular look
  },
  propsForDots: {
    r: '6',
    strokeWidth: '2',
    stroke: '#00b894',
  },
  propsForBackgroundLines: {
    strokeWidth: '0.5',
    stroke: '#e0e0e0', // Will be overridden by theme
  },
};

const getChartConfigForTheme = (colors: any, isDarkMode: boolean) => ({
  ...chartConfig,
  backgroundColor: colors.background,
  backgroundGradientFrom: colors.background,
  backgroundGradientTo: colors.background,
  color: (opacity = 1) => `rgba(${isDarkMode ? '255, 255, 255' : '0, 0, 0'}, ${opacity})`,
  labelColor: (opacity = 1) => `rgba(${isDarkMode ? '255, 255, 255' : '0, 0, 0'}, ${opacity})`,
  propsForBackgroundLines: {
    ...chartConfig.propsForBackgroundLines,
    stroke: isDarkMode ? '#444444' : '#e0e0e0',
  },
});
// --- End Chart Configuration ---

const HomeScreen = () => {
  
  const { session } = useAuth();
  const deviceColorScheme = useColorScheme();
  console.log("Device reports color scheme as:", deviceColorScheme);
  const preferredColorScheme: 'light' | 'dark' = deviceColorScheme === 'dark' || deviceColorScheme === 'light' ? deviceColorScheme : 'light'; 
  const isDarkMode = preferredColorScheme === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;
  console.log("Is dark mode:", isDarkMode);

  const [waterIntake, setWaterIntake] = useState<number>(0);
  // --- Replace single previous value with history stack ---
  // const [previousWaterIntake, setPreviousWaterIntake] = useState<number>(0);
  const [waterIntakeHistory, setWaterIntakeHistory] = useState<number[]>([0]); // Initialize with 0
  // --- End Replace ---
  const [goal, setGoal] = useState<number>(2000);
  const [weeklyData, setWeeklyData] = useState<any>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [modalVisible, setModalVisible] = useState<boolean>(false);
  const [customAmount, setCustomAmount] = useState<string>('');
  // --- Update canUndo logic ---
  // const [canUndo, setCanUndo] = useState<boolean>(false);
  const canUndo = waterIntakeHistory.length > 1; // Can undo if history has more than the initial state
  // --- End Update ---
  const [progress, setProgress] = useState<number>(0); // Local progress state for animation
  const [button1Value, setButton1Value] = useState<number>(250); // Default to 250
  const [button2Value, setButton2Value] = useState<number>(500); // Default to 500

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
      duration: 800, // Animation duration in ms
      useNativeDriver: true,
    }).start();

    // Play Lottie animation if intake increased
    if (waterIntake > (waterIntakeHistory.length > 1 ? waterIntakeHistory[waterIntakeHistory.length - 2] : 0) && lottieRef.current) {
        lottieRef.current.play();
    }
  },
   [waterIntake, goal, waterIntakeHistory]);

  // --- Implement useFocusEffect to Reload Data ---
  useFocusEffect(
    useCallback(() => {
      console.log('HomeScreen focused, reloading data...');
      if (session) {
        // Reload all relevant data when the screen comes into focus
        // This includes user preferences, today's intake, and weekly chart data
        loadUserData(session.user.id); // Reloads goal
        loadWeeklyData(session.user.id); // Reloads chart data
        loadTodaysIntake(session.user.id); // Reloads current intake
        // If useAuth provides loadUserPreferences, you could call it here too:
        // loadUserPreferences(session.user.id);
      }
    }, [session]) // Re-run if session changes
  );
  // --- End Implement useFocusEffect ---

  const loadUserData = async (userId: string) => {
    const { data, error } = await supabase
      .from('profiles')
      .select('water_goal, button_1_value, button_2_value') // Include button values
      .eq('id', userId)
      .single();

    if (data) {
      setGoal(data.water_goal || 2000);
      setButton1Value(data.button_1_value || 250); // Load button 1 value
      setButton2Value(data.button_2_value || 500); // Load button 2 value
    }
  };

  // Inside HomeScreen.tsx
const loadWeeklyData = async (userId: string) => {
  if (!userId) return;
  setLoading(true);
  const today = new Date();
  const sevenDaysAgo = new Date(today);
  sevenDaysAgo.setDate(today.getDate() - 6); // Last 7 days including today
  try {
    const { data, error } = await supabase // Wrap in try-catch for robustness
      .from('water_intake')
      .select('date, amount')
      .eq('user_id', userId)
      .gte('date', sevenDaysAgo.toISOString().split('T')[0])
      .lte('date', today.toISOString().split('T')[0])
      .order('date');

    if (error) {
      console.error('Error fetching weekly data:', error);
      // Important: Set weeklyData to a valid default structure, not null
      // This prevents downstream code from trying to access properties of null
      setWeeklyData({
        labels: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
        datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }],
      });
      setLoading(false);
      return; // Exit the function immediately after handling error
    }

    if (data && Array.isArray(data) && data.length > 0) { // Check length too
      // --- Process data for BarChart ---
      const labels = [];
      const amounts = [];
      // Create array with all 7 days
      for (let i = 6; i >= 0; i--) {
        const date = new Date();
        date.setDate(today.getDate() - i);
        const dateString = date.toISOString().split('T')[0];
        const dayName = date.toLocaleDateString('en-US', { weekday: 'short' }).slice(0, 2);
        labels.push(dayName);
        // Find data for this date
        const dayData = data.find((item: any) => item.date === dateString);
        amounts.push(dayData ? dayData.amount : 0);
      }
      // Create chart data structure
      const chartData = {
        labels: labels,
        datasets: [
          {
            data: amounts, // Ensure 'data' property name is used for the dataset
            color: (opacity = 1) => `rgba(42, 162, 214, ${opacity})`, // Modern blue from your file
          },
        ],
      };
      setWeeklyData(chartData);
    } else {
      // Handle case where data is null, undefined, or an empty array (no records)
      console.log('No weekly data found or data is empty array');
      setWeeklyData({
        labels: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
        datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }], // Ensure 'data' property name
      });
    }
  } catch (err) {
    console.error('Unexpected error in loadWeeklyData:', err);
    // Set a safe default structure on unexpected errors too
    setWeeklyData({
      labels: ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su'],
      datasets: [{ data: [0, 0, 0, 0, 0, 0, 0] }],
    });
  } finally {
    setLoading(false); // Always set loading to false in finally block
  }
};

  // --- Modify loadTodaysIntake to initialize history correctly ---
  const loadTodaysIntake = async (userId: string) => {
    const today = new Date().toISOString().split('T')[0];

    const { data, error } = await supabase
      .from('water_intake')
      .select('amount')
      .eq('user_id', userId)
      .eq('date', today)
      .single();

    if (data) {
      const initialAmount = data.amount;
      setWaterIntake(initialAmount);
      // Initialize history with just the current value loaded from DB
      // This ensures undo starts from the actual persisted state
      setWaterIntakeHistory([initialAmount]); 
      // setPreviousWaterIntake(initialAmount); // No longer needed
    } else {
       // If no data, ensure state is 0 and history is [0]
       setWaterIntake(0);
       setWaterIntakeHistory([0]);
    }
    // Ensure canUndo is correctly derived from history length
  };
  // --- End Modify ---

  // --- Modify addWater to use history stack ---
  const addWater = async (amount: number) => {
    if (!session) {
      Alert.alert('Please log in to track water intake');
      return;
    }

    // --- History Stack Logic ---
    // Save the *current* state to history before changing it
    // This allows undoing back to this state
    setWaterIntakeHistory(prevHistory => [...prevHistory, waterIntake]);
    // setCanUndo(true); // No longer needed, derived from history
    // --- End History Stack Logic ---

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
        // --- Revert on error using history ---
        // Pop the failed state and revert to the previous one
        setWaterIntakeHistory(prevHistory => {
            const newHistory = [...prevHistory];
            newHistory.pop(); // Remove the failed addition
            const revertedValue = newHistory.length > 0 ? newHistory[newHistory.length - 1] : 0;
            setWaterIntake(revertedValue);
            return newHistory;
        });
        // --- End Revert ---
      }
    } catch (error: any) {
      console.error('Error saving water intake:', error);
      Alert.alert('Error', `Failed to save water intake: ${error.message}`);
      // --- Revert on error using history ---
      setWaterIntakeHistory(prevHistory => {
            const newHistory = [...prevHistory];
            newHistory.pop(); // Remove the failed addition
            const revertedValue = newHistory.length > 0 ? newHistory[newHistory.length - 1] : 0;
            setWaterIntake(revertedValue);
            return newHistory;
        });
      // --- End Revert ---
    }
  };
  // --- End Modify ---

  // --- Modify undoLastAction to use history stack ---
  const undoLastAction = async () => {
    // --- History Stack Undo Logic ---
    if (!session || waterIntakeHistory.length <= 1) {
        // Cannot undo if there's no history or only the initial state
        // setCanUndo(false); // No longer needed
        return;
    }

    // Pop the current value
    const newHistory = [...waterIntakeHistory];
    newHistory.pop(); // Remove current state
    const previousAmount = newHistory[newHistory.length - 1]; // Get the new top (previous state)

    setWaterIntakeHistory(newHistory);
    setWaterIntake(previousAmount);
    // setCanUndo(newHistory.length > 1); // Update canUndo - no longer needed
    
    // Emit event for other screens with the reverted value
    emit('waterIntakeChanged', { amount: previousAmount });

    // Update database with the previous amount
    const today = new Date().toISOString().split('T')[0];

    try {
      const { error } = await supabase
        .from('water_intake')
        .upsert({
          user_id: session.user.id,
          date: today,
          amount: previousAmount // Use the value from history
        }, {
          onConflict: 'user_id,date'
        });

      if (error) {
        console.error('Error undoing water intake:', error);
        Alert.alert('Error', `Failed to undo: ${error.message}`);
        // Note: In a more robust system, you might want to revert the local state change
        // if the DB update fails, but for simplicity, we'll leave the local state as is.
      }
    } catch (error: any) {
      console.error('Error undoing water intake:', error);
      Alert.alert('Error', `Failed to undo: ${error.message}`);
    }
    // --- End History Stack Undo Logic ---
  };
  // --- End Modify ---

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
            // --- Reset history stack on log ---
            // setPreviousWaterIntake(0); // No longer needed
            setWaterIntakeHistory([0]); // Reset history to initial state
            // setCanUndo(false); // No longer needed, derived from history
            // --- End Reset ---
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
  // const canUndoNow = canUndo; // No longer needed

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
          // --- Modified Lottie Props for Continuous Loop ---
          loop={true} // Enable continuous looping
          // autoplay={true} // Often enabled by default with loop, but good to be explicit
          speed={0.8} // Adjust speed if needed (1.0 is normal, 0.5 is half speed, 2.0 is double)
          // onAnimationFinish={handleAnimationFinish} // Optional callback if needed
          // --- End Modified Props ---
          // Removed: loop={false} and speed={1.5}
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
          onPress={() => addWater(button1Value)} // Use custom button 1 value
        >
          <Text style={[styles.addButtonText, { color: colors.buttonText }]}>+{button1Value} ml</Text> {/* Display custom button 1 value */}
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.addButton, styles.addCustom, { backgroundColor: colors.secondary }]}
          onPress={handleCustomAmount}
        >
          <Text style={[styles.addButtonText, { color: colors.buttonText }]}>Custom</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.addButton, styles.add500, { backgroundColor: colors.buttonBackground }]}
          onPress={() => addWater(button2Value)} // Use custom button 2 value
        >
          <Text style={[styles.addButtonText, { color: colors.buttonText }]}>+{button2Value} ml</Text> {/* Display custom button 2 value */}
        </TouchableOpacity>
      </View>

      {/* Action Buttons Row - Undo and Log Progress */}
      {/* Update to use derived `canUndo` directly */}
      <View style={styles.actionButtonsRow}>
        <TouchableOpacity
          style={[
            styles.actionButton,
            styles.undoButton,
            {
              backgroundColor: colors.border,
              opacity: canUndo ? 1 : 0.5 // Use derived `canUndo`
            }
          ]}
          onPress={undoLastAction}
          disabled={!canUndo} // Use derived `canUndo`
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

      {/* Chart Section - Updated with BarChart */}
      <View style={styles.graphContainer}>
        <Text style={[styles.graphTitle, { color: colors.text }]}>Last 7 Days</Text>
        {loading ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : weeklyData &&
          Array.isArray(weeklyData.labels) &&
          weeklyData.labels.length > 0 &&
          Array.isArray(weeklyData.datasets) &&
          weeklyData.datasets.length > 0 &&
          Array.isArray(weeklyData.datasets[0]?.data) && // Check data array exists
          weeklyData.labels.length === weeklyData.datasets[0].data.length ? ( // Check matching lengths
          // Render the BarChart
          <BarChart
            data={weeklyData}
            width={380}
            height={200} // Slightly reduced height for a sleeker look
            yAxisLabel="" // No prefix
            yAxisSuffix=" ml" // Suffix for Y-axis values (kept from your file)
            chartConfig={{
              ...getChartConfigForTheme(colors, isDarkMode),
              // --- Modern Style Overrides (kept from your file) ---
              backgroundGradientFrom: colors.card, // Use card color for a subtle background
              backgroundGradientTo: colors.card,
              color: (opacity = 1) => `rgba(42, 162, 214, ${opacity})`, // Modern vibrant blue (kept)
              labelColor: (opacity = 1) => `rgba(${isDarkMode ? '255, 255, 255' : '0, 0, 0'}, ${opacity * 0.8})`, // Softer labels (kept)
              propsForBackgroundLines: {
                ...chartConfig.propsForBackgroundLines,
                stroke: isDarkMode ? '#333333' : '#e0e0e0', // Subtle grid lines (kept)
              },
              // --- End Modern Style Overrides ---
            }}
            verticalLabelRotation={0} // Keep labels horizontal
            style={styles.chart} // Uses the existing chart style
            showValuesOnTopOfBars={true} // Show values on top (kept from your file)
            fromZero={true} // Bars start from zero
            // Removed invalid barPercentage prop
          />
        ) : (
          <Text style={[styles.noDataText, { color: colors.textSecondary }]}>
            No chart data available yet.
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
  chart: {
    marginVertical: 8,
    borderRadius: 16,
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