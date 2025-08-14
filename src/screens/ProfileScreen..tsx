// src/screens/ProfileScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, Switch, TextInput, TouchableOpacity, Alert } from 'react-native';
import { useAuth } from '../context/AuthContext';
import { supabase } from '../lib/supabase';

const ProfileScreen = () => {
  const { session, signOut } = useAuth();
  const [waterGoal, setWaterGoal] = useState<number>(2000);
  const [notificationsEnabled, setNotificationsEnabled] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);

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
      .select('water_goal, notification_enabled')
      .eq('id', session.user.id)
      .single();

    if (data) {
      setWaterGoal(data.water_goal || 2000);
      setNotificationsEnabled(data.notification_enabled ?? true);
    }
    setLoading(false);
  };

  const updateProfile = async () => {
    if (!session) return;
    
    const { error } = await supabase
      .from('profiles')
      .upsert({
        id: session.user.id,
        water_goal: waterGoal,
        notification_enabled: notificationsEnabled,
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

  if (!session) {
    return (
      <View style={styles.container}>
        <Text>Not signed in</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.sectionTitle}>Profile</Text>
      
      <View style={styles.userInfo}>
        <Text style={styles.email}>{session.user.email}</Text>
      </View>

      <Text style={styles.sectionTitle}>Settings</Text>
      
      <View style={styles.settingItem}>
        <Text>Daily Water Goal (ml)</Text>
        <TextInput
          value={String(waterGoal)}
          onChangeText={(text) => setWaterGoal(Number(text) || 0)}
          keyboardType="numeric"
          style={styles.input}
        />
      </View>
      
      <View style={styles.settingItem}>
        <Text>Reminder Notifications</Text>
        <Switch
          value={notificationsEnabled}
          onValueChange={setNotificationsEnabled}
        />
      </View>
      
      <TouchableOpacity
        style={styles.saveButton}
        onPress={updateProfile}
      >
        <Text style={styles.saveButtonText}>Save Settings</Text>
      </TouchableOpacity>
      
      <TouchableOpacity
        style={styles.logoutButton}
        onPress={handleSignOut}
      >
        <Text style={styles.logoutButtonText}>Sign Out</Text>
      </TouchableOpacity>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
    marginTop: 10,
  },
  userInfo: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 20,
  },
  email: {
    fontSize: 16,
    color: '#333',
  },
  settingItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
    padding: 15,
    backgroundColor: '#f8f9fa',
    borderRadius: 10,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ccc',
    padding: 10,
    borderRadius: 5,
    width: 100,
    textAlign: 'center',
  },
  saveButton: {
    backgroundColor: '#00b894',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: 'center',
    marginBottom: 15,
  },
  saveButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
  logoutButton: {
    backgroundColor: '#ff7675',
    paddingVertical: 15,
    paddingHorizontal: 20,
    borderRadius: 5,
    alignItems: 'center',
  },
  logoutButtonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: 'bold',
  },
});

export default ProfileScreen;