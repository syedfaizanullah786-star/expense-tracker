import React, { useEffect, useState, Component, ReactNode } from 'react';
import { View, Text, StyleSheet, ActivityIndicator, ScrollView } from 'react-native';

// Error boundary to catch JS errors and display them instead of crashing
class ErrorBoundary extends Component<
  { children: ReactNode },
  { error: string | null }
> {
  state = { error: null };
  componentDidCatch(error: Error) {
    this.setState({ error: error.message + '\n' + error.stack });
  }
  render() {
    if (this.state.error) {
      return (
        <ScrollView contentContainerStyle={styles.container}>
          <Text style={styles.errorTitle}>JS Error</Text>
          <Text style={styles.error}>{this.state.error}</Text>
        </ScrollView>
      );
    }
    return this.props.children;
  }
}

function AppContent() {
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    (async () => {
      try {
        const { getDatabase } = await import('./src/database/migrations');
        await getDatabase();
        setStatus('ready');
      } catch (e: unknown) {
        const msg = e instanceof Error ? e.message + '\n' + e.stack : String(e);
        setErrorMsg(msg);
        setStatus('error');
      }
    })();
  }, []);

  if (status === 'loading') {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="large" color="#fff" />
        <Text style={styles.label}>Initialising database…</Text>
      </View>
    );
  }

  if (status === 'error') {
    return (
      <ScrollView contentContainerStyle={styles.container}>
        <Text style={styles.errorTitle}>Startup Error</Text>
        <Text style={styles.error}>{errorMsg}</Text>
      </ScrollView>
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

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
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
  errorTitle: {
    color: '#EF9A9A',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 12,
  },
  error: {
    color: '#EF9A9A',
    fontSize: 11,
    fontFamily: 'monospace',
    textAlign: 'left',
  },
});
