import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { signOut, User } from 'firebase/auth';
import { collection, getDocs, query, where } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Button, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../../firebase';
import { useAuth } from '../AuthContext';

const RECENT_ACTIVITY: { id: string; icon: typeof Ionicons.defaultProps['name']; text: string; page: 'follow-up-reminders' | 'application-details' }[] = [
  { id: '1', icon: 'alarm', text: 'Follow up with Google tomorrow', page: 'follow-up-reminders' },
  { id: '2', icon: 'call', text: 'Scheduled interview with Amazon', page: 'follow-up-reminders' },
  { id: '3', icon: 'mail', text: 'Received offer from Microsoft', page: 'application-details' },
];

export default function DashboardScreen() {
  const { user, loading } = useAuth() as { user: User | null, loading: boolean };
  const router = useRouter();
  const [applications, setApplications] = useState<any[]>([]);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useFocusEffect(
    React.useCallback(() => {
      const fetchApplications = async () => {
        if (!user) return;
        setFetching(true);
        setFetchError(null);
        try {
          const q = query(collection(db, 'applications'), where('userId', '==', user.uid));
          const querySnapshot = await getDocs(q);
          const apps = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setApplications(apps);
        } catch (err: any) {
          setFetchError(err.message || 'Failed to fetch applications.');
        } finally {
          setFetching(false);
        }
      };
      if (user) fetchApplications();
    }, [user])
  );

  if (loading || fetching) {
    return (
      <View style={styles.centered}><ActivityIndicator size="large" color="#007AFF" /></View>
    );
  }

  if (!user) {
    return null; // Will redirect
  }

  const handleSignOut = async () => {
    await signOut(auth);
    router.replace('/login');
  };

  // Status overview counts
  const statusCounts = applications.reduce(
    (acc, app) => {
      acc[app.status] = (acc[app.status] || 0) + 1;
      return acc;
    },
    { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 } as Record<string, number>
  );

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32 }}>
      <Text style={styles.header}>Applica Dashboard</Text>
      {/* Status Cards */}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.statusCardScroll}>
        {applications.length === 0 ? (
          <View style={styles.statusCard}><Text>No applications yet.</Text></View>
        ) : (
          applications.map(app => (
            <TouchableOpacity
              key={app.id}
              style={styles.statusCard}
              onPress={() => router.push(`/application-details/${app.id}` as any)}
              activeOpacity={0.8}
            >
              <Ionicons name="briefcase" size={32} color="#007AFF" style={{ marginBottom: 8 }} />
              <Text style={styles.statusCardTitle}>{app.companyName}</Text>
              <Text style={styles.statusCardSubtitle}>{app.jobTitle}</Text>
              <Text style={styles.statusCardStatus}>{app.status}</Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>
      {/* Status Overview */}
      <View style={styles.statusOverviewRow}>
        {['Applied', 'Interview', 'Offer', 'Rejected'].map(label => (
          <TouchableOpacity
            key={label}
            style={styles.statusOverviewBox}
            onPress={() => router.push('/analytics')}
            activeOpacity={0.7}
          >
            <Text style={styles.statusOverviewCount}>{statusCounts[label]}</Text>
            <Text style={styles.statusOverviewLabel}>{label}</Text>
          </TouchableOpacity>
        ))}
      </View>
      {/* Add Application Button */}
      <TouchableOpacity
        style={styles.addButton}
        onPress={() => router.push('/add-application')}
        activeOpacity={0.85}
      >
        <Ionicons name="add" size={20} color="#fff" style={{ marginRight: 8 }} />
        <Text style={styles.addButtonText}>Add Application</Text>
      </TouchableOpacity>
      {/* Recent Activity */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Activity</Text>
        <FlatList
          data={RECENT_ACTIVITY}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={styles.activityRow}
              onPress={() => router.push(`/${item.page}` as const)}
              activeOpacity={0.7}
            >
              <Ionicons name={item.icon} size={20} color="#007AFF" style={{ marginRight: 12 }} />
              <Text>{item.text}</Text>
            </TouchableOpacity>
          )}
        />
      </View>
      {fetchError && <Text style={{ color: 'red', marginBottom: 12 }}>{fetchError}</Text>}
      <Button title="Sign Out" onPress={handleSignOut} color="#d9534f" />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 20,
    alignSelf: 'center',
  },
  statusCardScroll: {
    marginBottom: 20,
  },
  statusCard: {
    width: 180,
    height: 120,
    backgroundColor: '#f9f9f9',
    borderRadius: 12,
    marginRight: 16,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000',
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  statusCardTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 2,
  },
  statusCardSubtitle: {
    color: '#555',
    fontSize: 14,
    marginBottom: 2,
  },
  statusCardStatus: {
    color: '#007AFF',
    fontWeight: 'bold',
    fontSize: 13,
    marginTop: 2,
  },
  statusOverviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
  },
  statusOverviewBox: {
    flex: 1,
    backgroundColor: '#f0f0f0',
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 16,
    marginHorizontal: 4,
  },
  statusOverviewCount: {
    fontWeight: 'bold',
    fontSize: 18,
    color: '#007AFF',
  },
  statusOverviewLabel: {
    color: '#333',
    fontSize: 13,
    marginTop: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignSelf: 'center',
    marginBottom: 24,
    marginTop: 8,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  section: {
    marginBottom: 24,
  },
  sectionTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 12,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
}); 