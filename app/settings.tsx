import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { StyleSheet, Switch, Text, View, TouchableOpacity } from 'react-native';

export default function SettingsScreen() {
  const [isDark, setIsDark] = useState(true);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [biometricEnabled, setBiometricEnabled] = useState(false);


  return (
    <View style={styles.container}>
      <View style={styles.card}>
        <Text style={styles.title}>Settings</Text>
        
        {/* Appearance Section */}
        <Text style={styles.sectionHeader}>Appearance</Text>
        <View style={styles.settingRow}>
          <Ionicons name="moon" size={24} color="#a1a1a6" style={styles.icon} />
          <Text style={styles.settingLabel}>Dark Theme</Text>
          <Switch
            value={isDark}
            onValueChange={() => setIsDark(!isDark)}
            thumbColor={isDark ? '#007AFF' : '#ccc'}
            trackColor={{ true: '#333', false: '#ccc' }}
          />
        </View>

        {/* Notifications Section */}
        <Text style={styles.sectionHeader}>Notifications</Text>
        <View style={styles.settingRow}>
          <Ionicons name="notifications" size={24} color="#a1a1a6" style={styles.icon} />
          <Text style={styles.settingLabel}>Enable Notifications</Text>
          <Switch
            value={notificationsEnabled}
            onValueChange={() => setNotificationsEnabled(!notificationsEnabled)}
            thumbColor={notificationsEnabled ? '#007AFF' : '#ccc'}
            trackColor={{ true: '#333', false: '#ccc' }}
          />
        </View>

        {/* Security Section */}
        <Text style={styles.sectionHeader}>Security</Text>
        <View style={styles.settingRow}>
          <Ionicons name="finger-print" size={24} color="#a1a1a6" style={styles.icon} />
          <Text style={styles.settingLabel}>Biometric Login</Text>
          <Switch
            value={biometricEnabled}
            onValueChange={() => setBiometricEnabled(!biometricEnabled)}
            thumbColor={biometricEnabled ? '#007AFF' : '#ccc'}
            trackColor={{ true: '#333', false: '#ccc' }}
          />
        </View>

        {/* Support Section */}
        <Text style={styles.sectionHeader}>Support</Text>
        <TouchableOpacity style={styles.settingRow}>
          <Ionicons name="help-circle" size={24} color="#a1a1a6" style={styles.icon} />
          <Text style={styles.settingLabel}>Help Center</Text>
          <Ionicons name="chevron-forward" size={18} color="#a1a1a6" />
        </TouchableOpacity>
        <TouchableOpacity style={styles.settingRow}>
          <Ionicons name="document-text" size={24} color="#a1a1a6" style={styles.icon} />
          <Text style={styles.settingLabel}>Terms & Privacy</Text>
          <Ionicons name="chevron-forward" size={18} color="#a1a1a6" />
        </TouchableOpacity>

        {/* Disclaimer */}
        <Text style={styles.disclaimer}>
          Note: These settings are for demonstration purposes only.
        </Text>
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
  sectionHeader: {
    color: '#a1a1a6',
    fontSize: 14,
    fontWeight: '500',
    marginTop: 16,
    marginBottom: 12,
    textTransform: 'uppercase',
  },
  settingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 20,
    width: '100%',
  },
  icon: {
    marginRight: 12,
  },
  settingLabel: {
    color: '#d1d1d6',
    fontSize: 16,
    flex: 1,
  },
  languageValue: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  languageText: {
    color: '#a1a1a6',
    fontSize: 16,
    marginRight: 4,
  },
  disclaimer: {
    color: '#666',
    fontSize: 12,
    marginTop: 24,
    fontStyle: 'italic',
    alignSelf: 'center',
  },
});