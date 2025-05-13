import { useRouter } from 'expo-router';
import { Button, Text, View } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' }}>
      <Text>Welcome to Applica!</Text>
      <Text style={{ marginBottom: 24 }}>This is the home tab. Use the navigation to access other features.</Text>
      <Button title="Go to Login / Signup" onPress={() => router.push('/login')} />
    </View>
  );
}
