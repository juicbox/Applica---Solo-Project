import { Redirect } from 'expo-router';

export default function IndexPage() {
  // Automatically redirect to the dashboard tab
  return <Redirect href="/(tabs)/dashboard" />;
}