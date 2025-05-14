import { Drawer } from 'expo-router/drawer';
import CustomDrawerContent from './CustomDrawerContent';

export default function DrawerLayout() {
  return (
    <Drawer
      drawerContent={props => <CustomDrawerContent {...props} />}
      screenOptions={{
        headerShown: true,
        drawerActiveTintColor: '#007AFF',
        drawerInactiveTintColor: '#a1a1a6',
        drawerStyle: { backgroundColor: '#1e1e1e' },
        drawerLabelStyle: { color: '#f5f5f7' },
      }}
    >
      <Drawer.Screen
        name="(tabs)"
        options={{
          title: 'Dashboard',
        }}
      />
      <Drawer.Screen
        name="settings"
        options={{
          title: 'Settings',
        }}
      />
    </Drawer>
  );
} 