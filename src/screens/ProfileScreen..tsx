// src/screens/ProfileScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, TextInput, TouchableOpacity, Alert, useColorScheme, ScrollView } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';
import { lightColors, darkColors } from '../theme';

const ProfileScreen = () => {
  const { session, signOut } = useAuth();
  const colorScheme = useColorScheme();
  const isDarkMode = colorScheme === 'dark';
  const colors = isDarkMode ? darkColors : lightColors;

  const [waterGoal, setWaterGoal] = useState<number>(2000);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);
  const [useOunces, setUseOunces] = useState<boolean>(false);
  const [button1Value, setButton1Value] = useState<number>(250); // New state for button 1
  const [button2Value, setButton2Value] = useState<number>(500); // New state for button 2
  const [loading, setLoading] = useState<boolean>(true);
  const [goalInput, setGoalInput] = useState<string>('2000');

  useEffect(() => {
    if (session) {
      loadProfile();
    }
  }, [session]);

  const loadProfile = async () => {
    if (!session) return;
    
    setLoading(true);
    const { data, error } = await supabase
      .from('profiles')
      .select('water_goal, notification_enabled, use_ounces, button_1_value, button_2_value') // Include new columns
      .eq('id', session.user.id)
      .single();

    if (data) {
      setWaterGoal(data.water_goal || 2000);
      setGoalInput((data.water_goal || 2000).toString());
      setNotificationsEnabled(data.notification_enabled ?? true);
      setUseOunces(data.use_ounces ?? false);
      setButton1Value(data.button_1_value || 250); // Load button 1 value
      setButton2Value(data.button_2_value || 500); // Load button 2 value
    }
    setLoading(false);
  };

  const updateProfile = async () => {
    if (!session) return;
    
    // Parse the input based on the current unit setting
    const goalInMl = useOunces ? Math.round(parseFloat(goalInput) * 29.5735) : Math.round(parseFloat(goalInput));

    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: session.user.id,
        water_goal: goalInMl, // Always store in ml
        notification_enabled: notificationsEnabled,
        use_ounces: useOunces,
        button_1_value: button1Value, // Save button 1 value
        button_2_value: button2Value, // Save button 2 value
        updated_at: new Date(),
      });

    if (error) {
      Alert.alert('Error', 'Failed to update profile');
    } else {
      Alert.alert('Success', 'Profile updated successfully');
    }
  };

  const handleSignOut = async () => {
    Alert.alert(
      'Sign Out',
      'Are you sure you want to sign out?',
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Sign Out', onPress: signOut, style: 'destructive' },
      ]
    );
  };

  // Update goalInput when useOunces changes to reflect the current goal in the new unit
  useEffect(() => {
    if (useOunces) {
      // Convert current ml goal to oz for display
      const ozValue = waterGoal / 29.5735;
      setGoalInput(ozValue.toFixed(1));
    } else {
      // Show ml value
      setGoalInput(waterGoal.toString());
    }
  }, [useOunces, waterGoal]);

  if (!session) {
    return (
      <View style={styles.container}>
        <Text>Not signed in</Text>
      </View>
    );
  }

  return (
    <ScrollView style={[styles.container, { backgroundColor: colors.background }]}>
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Profile</Text>
      
      <View style={[styles.userInfo, { backgroundColor: colors.card }]}>
        <Text style={[styles.email, { color: colors.text }]}>{session.user.email}</Text>
      </View>

      <Text style={[styles.sectionTitle, { color: colors.text }]}>Settings</Text>
      
      {/* Water Goal Setting */}
      <View style={[styles.settingItem, { backgroundColor: colors.card }]}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Daily Water Goal</Text>
        <TextInput
          style={[styles.input, { 
            borderColor: colors.border, 
            color: colors.text,
            backgroundColor: colors.background 
          }]}
          value={goalInput}
          onChangeText={setGoalInput}
          keyboardType="numeric"
        />
        <Text style={[styles.unitLabel, { color: colors.textSecondary }]}>
          {useOunces ? 'oz' : 'ml'}
        </Text>
      </View>
      
      {/* Notification Setting */}
      <View style={[styles.settingItem, { backgroundColor: colors.card }]}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Reminder Notifications</Text>
        <Switch
          value={notificationsEnabled}
          onValueChange={setNotificationsEnabled}
          trackColor={{ false: colors.border, true: colors.primary }}
        />
      </View>
      
      {/* Unit Toggle
      <View style={[styles.settingItem, { backgroundColor: colors.card }]}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Use Ounces (oz)</Text>
        <Switch
          value={useOunces}
          onValueChange={setUseOunces}
          trackColor={{ false: colors.border, true: colors.primary }}
        />
      </View> */}

      {/* Custom Button Values */}
      <Text style={[styles.sectionTitle, { color: colors.text }]}>Customize Buttons</Text>
      
      <View style={[styles.settingItem, { backgroundColor: colors.card }]}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Button 1 Value</Text>
        <TextInput
          style={[styles.input, { 
            borderColor: colors.border, 
            color: colors.text,
            backgroundColor: colors.background 
          }]}
          value={button1Value.toString()}
          onChangeText={(text) => setButton1Value(parseInt(text) || 0)}
          keyboardType="numeric"
        />
        <Text style={[styles.unitLabel, { color: colors.textSecondary }]}>
          ml
        </Text>
      </View>
      
      <View style={[styles.settingItem, { backgroundColor: colors.card }]}>
        <Text style={[styles.settingLabel, { color: colors.text }]}>Button 2 Value</Text>
        <TextInput
          style={[styles.input, { 
            borderColor: colors.border, 
            color: colors.text,
            backgroundColor: colors.background 
          }]}
          value={button2Value.toString()}
          onChangeText={(text) => setButton2Value(parseInt(text) || 0)}
          keyboardType="numeric"
        />
        <Text style={[styles.unitLabel, { color: colors.textSecondary }]}>
          ml
        </Text>
      </View>
      
      <TouchableOpacity
        style={[styles.saveButton, { backgroundColor: colors.buttonBackground }]}
        onPress={updateProfile}
      >
        <Text style={[styles.saveButtonText, { color: colors.buttonText }]}>Save Settings</Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={[styles.logoutButton, { backgroundColor: colors.danger }]}
        onPress={handleSignOut}
      >
        <Text style={[styles.logoutButtonText, { color: colors.buttonText }]}>Sign Out</Text>
      </TouchableOpacity>
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  userInfo: {
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  email: {
    fontSize: 16,
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
    padding: 15,
    borderRadius: 10,
  },
  settingLabel: {
    fontSize: 16,
    flex: 1,
  },
  input: {
    borderWidth: 1,
    padding: 10,
    borderRadius: 5,
    width: 80,
    textAlign: 'center',
  },
  unitLabel: {
    marginLeft: 10,
    fontSize: 16,
  },
  saveButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 15,
  },
  saveButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoutButton: {
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: 'center',
  },
  logoutButtonText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ProfileScreen;