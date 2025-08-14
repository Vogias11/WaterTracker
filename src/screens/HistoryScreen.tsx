// src/screens/HistoryScreen.tsx
import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, ActivityIndicator } from 'react-native';
import { supabase } from '../lib/supabase';
import { useAuth } from '../context/AuthContext';

const HistoryScreen = () => {
  const { session } = useAuth();
  const [historyData, setHistoryData] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    if (session) {
      loadHistoryData(session.user.id);
    }
  }, [session]);

  const loadHistoryData = async (userId: string) => {
    if (!userId) return;
    
    setLoading(true);
    
    const { data, error } = await supabase
      .from('water_intake')
      .select('date, amount')
      .eq('user_id', userId)
      .order('date', { ascending: false })
      .limit(30); // Limit to last 30 entries

    if (data) {
      setHistoryData(data);
    }
    
    setLoading(false);
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      year: 'numeric', 
      month: 'long', 
      day: 'numeric' 
    });
  };

  if (!session) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Please Log In</Text>
        <Text style={styles.subtitle}>Log in to view your history</Text>
      </View>
    );
  }

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>Water Intake History</Text>
      {loading ? (
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#00b894" />
        </View>
      ) : historyData.length > 0 ? (
        <View>
          {historyData.map((entry, index) => (
            <View key={index} style={styles.historyItem}>
              <Text style={styles.dateText}>{formatDate(entry.date)}</Text>
              <Text style={styles.amountText}>{`${entry.amount}ml`}</Text>
            </View>
          ))}
        </View>
      ) : (
        <View style={styles.centerContainer}>
          <Text style={styles.noData}>No history available.</Text>
        </View>
      )}
    </ScrollView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  centerContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  title: {
    fontSize: 20,
    fontWeight: 'bold',
    marginBottom: 20,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    marginBottom: 30,
    textAlign: 'center',
  },
  historyItem: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  dateText: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  amountText: {
    fontSize: 16,
    color: '#00b894',
    fontWeight: 'bold',
  },
  noData: {
    fontSize: 16,
    color: '#666',
    marginTop: 20,
    textAlign: 'center',
  },
});

export default HistoryScreen;