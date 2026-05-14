import React, { useEffect, useState } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { getDatabase } from './src/database/migrations';

export default function App() {
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getDatabase()
      .then(() => setReady(true))
      .catch((e) => setError(String(e)));
  }, []);

  if (error) {
    return (
      <View style={styles.container}>
        <Text style={styles.error}>DB Error: {error}</Text>
      </View>
    );
  }

  if (!ready) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#1B5E20" />
        <Text style={styles.label}>Loading RupeeSense…</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>₹ RupeeSense</Text>
      <Text style={styles.subtitle}>Database ready ✓</Text>
      <Text style={styles.note}>Scaffold running — screens coming next.</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1B5E20',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  title: {
    fontSize: 36,
    fontWeight: 'bold',
    color: '#fff',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 18,
    color: '#A5D6A7',
    marginBottom: 16,
  },
  note: {
    fontSize: 13,
    color: '#81C784',
    textAlign: 'center',
  },
  label: {
    marginTop: 16,
    color: '#A5D6A7',
    fontSize: 16,
  },
  error: {
    color: '#EF9A9A',
    fontSize: 14,
    textAlign: 'center',
  },
});
