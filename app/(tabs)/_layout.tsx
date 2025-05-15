import { Ionicons } from '@expo/vector-icons';
import { Tabs, useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';

function FloatingHamburger() {
  const [showMenu, setShowMenu] = useState(false);
  const [fadeAnim] = useState(new Animated.Value(0));
  const router = useRouter();

  const toggleMenu = () => {
    if (!showMenu) {
      setShowMenu(true);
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
      }).start(() => setShowMenu(false));
    }
  };

  const navigateTo = (route) => {
    setShowMenu(false);
    router.push(route);
  };

  const menuItems = [
    { route: '/dashboard', icon: 'grid-outline', label: 'Dashboard', position: 300, color: '#4A90E2' },
    { route: '/follow-up-reminders', icon: 'alarm-outline', label: 'Reminders', position: 240, color: '#50C878' },
    { route: '/analytics', icon: 'bar-chart-outline', label: 'Analytics', position: 180, color: '#FF7F50' },
    { route: '/profile', icon: 'person-circle-outline', label: 'Profile', position: 120, color: '#9370DB' },
    { route: '/settings', icon: 'settings-outline', label: 'Settings', position: 60, color: '#007AFF' },
  ];

  return (
    <View style={styles.fabContainer} pointerEvents="box-none">
      {showMenu && (
        <>
          {menuItems.map((item) => (
            <Animated.View 
              key={item.route}
              style={[
                styles.fab, 
                styles.menuFab, 
                { 
                  opacity: fadeAnim, 
                  bottom: item.position,
                  backgroundColor: item.color,
                  shadowColor: '#000',
                  shadowOffset: { width: 0, height: 2 },
                  shadowOpacity: 0.3,
                  shadowRadius: 4,
                  elevation: 6,
                }
              ]}
            > 
              <Pressable 
                onPress={() => navigateTo(item.route)} 
                style={({ pressed }) => [
                  styles.fabButton,
                  { opacity: pressed ? 0.6 : 1 }
                ]}
              >
                <Ionicons name={item.icon} size={28} color="#fff" />
              </Pressable>
            </Animated.View>
          ))}
        </>
      )}
      <View style={[styles.fab, styles.hamburgerFab, {
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.3,
        shadowRadius: 4,
        elevation: 6,
      }]}>
        <Pressable 
          onPress={toggleMenu} 
          style={({ pressed }) => [
            styles.fabButton,
            { opacity: pressed ? 0.6 : 1 }
          ]}
        >
          <Ionicons name={showMenu ? 'close' : 'menu'} size={28} color="#fff" />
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
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="dashboard"
          options={{
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="follow-up-reminders"
          options={{
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="analytics"
          options={{
            tabBarButton: () => null,
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            tabBarButton: () => null,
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
  menuFab: {
    position: 'absolute',
    right: 0,
  },
});