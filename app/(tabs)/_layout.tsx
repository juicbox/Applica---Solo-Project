import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { doc, getDoc } from 'firebase/firestore';
import { db } from '../../firebase';

function FloatingHamburger() {
  const [showSettings, setShowSettings] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const router = useRouter();

  const toggleSettings = () => {
    if (!showSettings) {
      setShowSettings(true);
      Animated.timing(fadeAnim, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    } else {
      Animated.timing(fadeAnim, {
        toValue: 0,
        duration: 200,
        useNativeDriver: true,
      }).start(() => setShowSettings(false));
    }
  };

  const goToSettings = () => {
    setShowSettings(false);
    router.push('/settings');
  };

  return (
    <View style={styles.fabContainer} pointerEvents="box-none">
      {showSettings && (
        <Animated.View style={[styles.fab, styles.settingsFab, { opacity: fadeAnim, bottom: 90 }]}> 
          <Pressable onPress={goToSettings} style={styles.fabButton}>
            <Ionicons name="settings-outline" size={28} color="#fff" />
          </Pressable>
        </Animated.View>
      )}
      <View style={[styles.fab, styles.hamburgerFab]}>
        <Pressable onPress={toggleSettings} style={styles.fabButton}>
          <Ionicons name="menu" size={28} color="#fff" />
        </Pressable>
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <>
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: '#007AFF',
          tabBarInactiveTintColor: '#a1a1a6',
          tabBarStyle: {
            backgroundColor: '#1e1e1e',
            borderTopColor: '#2a2a2a',
            height: Platform.OS === 'ios' ? 90 : 60,
            paddingBottom: Platform.OS === 'ios' ? 30 : 10,
            paddingTop: 10,
            ...Platform.select({
              ios: { position: 'absolute' },
              default: {},
            })
          },
        }}>
        {/* Index tab is hidden from the UI but still exists for routing */}
        <Tabs.Screen
          name="index"
          options={{
            tabBarButton: () => null, // This removes the tab button from the tab bar
          }}
        />
        <Tabs.Screen
          name="dashboard"
          options={{
            title: 'Dashboard',
            tabBarIcon: ({ color, size }) => <Ionicons name="grid-outline" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="follow-up-reminders"
          options={{
            title: 'Reminders',
            tabBarIcon: ({ color, size }) => <Ionicons name="alarm-outline" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            title: 'Analytics',
            tabBarIcon: ({ color, size }) => <Ionicons name="bar-chart-outline" size={size} color={color} />,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: 'Profile',
            tabBarIcon: ({ color, size }) => <Ionicons name="person-circle-outline" size={size} color={color} />,
          }}
        />
      </Tabs>
      <FloatingHamburger />
    </>
  );
}

const styles = StyleSheet.create({
  fabContainer: {
    position: 'absolute',
    right: 24,
    bottom: 24,
    zIndex: 100,
    alignItems: 'flex-end',
    pointerEvents: 'box-none',
  },
  fab: {
    backgroundColor: 'rgba(30,30,30,0.8)',
    borderRadius: 28,
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 6,
  },
  fabButton: {
    width: 56,
    height: 56,
    justifyContent: 'center',
    alignItems: 'center',
  },
  hamburgerFab: {
    backgroundColor: 'rgba(30,30,30,0.8)',
  },
  settingsFab: {
    backgroundColor: '#007AFF',
  },
});
