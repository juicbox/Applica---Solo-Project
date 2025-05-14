import { Ionicons } from '@expo/vector-icons';
import { DrawerContentScrollView, DrawerItem } from '@react-navigation/drawer';
import { useRouter } from 'expo-router';
import { getAuth, signOut } from 'firebase/auth';
import React from 'react';
import { Alert, StyleSheet, View } from 'react-native';

export default function CustomDrawerContent(props: any) {
  const router = useRouter();

  const handleSignOut = async () => {
    try {
      await signOut(getAuth());
      router.replace('/login');
    } catch (err: any) {
      Alert.alert('Sign Out Error', err.message || 'Failed to sign out.');
    }
  };

  return (
    <DrawerContentScrollView {...props} contentContainerStyle={styles.container}>
      <View style={styles.listSection}>
        <DrawerItem
          label="Home"
          icon={({ color, size }) => <Ionicons name="home-outline" size={size} color={color} />}
          labelStyle={styles.label}
          onPress={() => router.replace('/(tabs)/dashboard')}
        />
        <DrawerItem
          label="Settings"
          icon={({ color, size }) => <Ionicons name="settings-outline" size={size} color={color} />}
          labelStyle={styles.label}
          onPress={() => router.replace('/settings')}
        />
      </View>
      <View style={styles.bottomSection}>
        <DrawerItem
          label="Sign Out"
          icon={({ color, size }) => <Ionicons name="log-out-outline" size={size} color="#ff6b6b" />}
          labelStyle={[styles.label, { color: '#ff6b6b' }]}
          onPress={handleSignOut}
        />
      </View>
    </DrawerContentScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e1e1e',
    paddingTop: 0,
  },
  listSection: {
    flex: 1,
    paddingTop: 20,
  },
  bottomSection: {
    borderTopWidth: 1,
    borderTopColor: '#222',
    paddingVertical: 10,
    marginBottom: 10,
  },
  label: {
    color: '#f5f5f7',
    fontSize: 16,
  },
}); 