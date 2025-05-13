import { useRouter } from 'expo-router';
import { Button, Image, StyleSheet, Text, View } from 'react-native';

export default function HomeScreen() {
  const router = useRouter();
  
  return (
    <View style={styles.container}>
      <Image 
        source={require('../../assets/images/Logo.png')} 
        resizeMode="contain"
      />
      <Text style={styles.title}>Welcome to Applica!</Text>
      <Text style={styles.subtitle}>This is the home tab. Use the navigation to access other features.</Text>
      <View style={styles.buttonContainer}>
        <Button 
          title="Go to Login / Signup" 
          onPress={() => router.push('/login')}
          color="#6195EC" 
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
    padding: 20,
  },
  logo: {
    width: 200, // Increased from 150 to 200
    height: 200, // Increased from 150 to 200,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#666',
    paddingHorizontal: 20,
    lineHeight: 24,
  },
  buttonContainer: {
    width: '80%',
    borderRadius: 8,
    overflow: 'hidden',
  },
  buttonHover: {
    backgroundColor: '#333', // Dark gray when hovered
    transform: [{ scale: 1.02 }], // Slight scale up effect
  },
});