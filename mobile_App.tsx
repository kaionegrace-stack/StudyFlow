import React, { useEffect, useState } from 'react';
import { SafeAreaView, Button, TextInput, Text, FlatList, View, Alert } from 'react-native';
import * as Notifications from 'expo-notifications';
import Constants from 'expo-constants';
import { createClient } from '@supabase/supabase-js';
import axios from 'axios';

const SUPABASE_URL = process.env.SUPABASE_URL!;
const SUPABASE_ANON = process.env.SUPABASE_ANON_KEY!;
const API_BASE = process.env.API_BASE || 'http://localhost:3000';

const supabase = createClient(SUPABASE_URL, SUPABASE_ANON);

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [goals, setGoals] = useState('');
  const [plans, setPlans] = useState<any[]>([]);

  useEffect(() => {
    supabase.auth.getSession().then(r => setUser(r.data.session?.user || null));
    supabase.auth.onAuthStateChange((_e, s) => setUser(s?.session?.user || null));
    registerForPushNotificationsAsync();
    fetchPlans();
  }, []);

  async function registerForPushNotificationsAsync() {
    if (!Constants.isDevice) {
      console.log('Must use physical device for push notifications');
      return;
    }
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== 'granted') {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus !== 'granted') {
      Alert.alert('Permission required for notifications');
      return;
    }
    const tokenData = await Notifications.getExpoPushTokenAsync();
    const token = tokenData.data;
    // Send to server
    await axios.post(`${API_BASE}/api/expo/register-token`, { token }, { withCredentials: true });
  }

  async function fetchPlans() {
    const { data } = await supabase.from('study_plans').select('*').order('created_at', { ascending: false }).limit(20);
    setPlans(data || []);
  }

  async function signIn() {
    await supabase.auth.signInWithOAuth({ provider: 'github' });
  }

  async function generate() {
    await axios.post(`${API_BASE}/api/openai/generate-plan`, { goals });
    fetchPlans();
  }

  return (
    <SafeAreaView style={{ padding: 16, flex: 1 }}>
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
        <Text style={{ fontSize: 20 }}>StudyFlow</Text>
        {user ? <Button title="Sign out" onPress={() => supabase.auth.signOut()} /> : <Button title="Sign in" onPress={signIn} />}
      </View>

      <TextInput value={goals} onChangeText={setGoals} placeholder="Describe your goals" style={{ borderWidth: 1, padding: 8, marginTop: 12 }} />
      <Button title="Generate Plan" onPress={generate} />

      <FlatList data={plans} keyExtractor={i => i.id} renderItem={({ item }) => (
        <View style={{ borderWidth: 1, padding: 8, marginTop: 8 }}>
          <Text style={{ fontWeight: 'bold' }}>{item.title}</Text>
          <Text>{JSON.stringify(item.plan?.milestones || [], null, 2)}</Text>
        </View>
      )} />
    </SafeAreaView>
  );
}