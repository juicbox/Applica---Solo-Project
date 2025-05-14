import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View } from 'react-native';

export default function SettingsScreen() {
  const [isDark, setIsDark] = useState(true);
  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Settings</Text>
        <View style={styles.settingRow}>
          <Ionicons name="moon" size={24} color="#a1a1a6" style={{ marginRight: 12 }} />
          <Text style={styles.settingLabel}>Dark Theme</Text>
          <Switch
            value={isDark}
            onValueChange={() => setIsDark(!isDark)}
            thumbColor={isDark ? '#007AFF' : '#ccc'}
            trackColor={{ true: '#333', false: '#ccc' }}
            disabled
          />
        </View>
        <Text style={styles.placeholder}>More settings coming soon...</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
    alignItems: 'center',
    paddingTop: 60,
  },
  card: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 24,
    width: '90%',
    alignItems: 'flex-start',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    marginBottom: 16,
  },
  title: {
    color: '#f5f5f7',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
  },
  settingLabel: {
    color: '#d1d1d6',
    fontSize: 16,
    flex: 1,
  },
  placeholder: {
    color: '#a1a1a6',
    fontSize: 14,
    marginTop: 20,
  },
}); 