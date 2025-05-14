import { useFocusEffect } from '@react-navigation/native';
import { collection, getDocs, query, where } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebase';
import { useAuth } from '../AuthContext';

export default function AnalyticsScreen() {
  const { user } = useAuth() as { user: any, loading: boolean };
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState('All');
  
  useFocusEffect(
    React.useCallback(() => {
      const fetchApplications = async () => {
        if (!user) return;
        setLoading(true);
        setError(null);
        try {
          const q = query(collection(db, 'applications'), where('userId', '==', user.uid));
          const querySnapshot = await getDocs(q);
          const apps = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setApplications(apps);
        } catch (err: any) {
          setError(err.message || 'Failed to fetch applications');
        } finally {
          setLoading(false);
        }
      };
      
      fetchApplications();
    }, [user])
  );
  
  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#007AFF" /></View>;
  }
  
  // Filter applications based on selected filter
  const filteredApplications = applications.filter(app => {
    if (filter === 'All') return true;
    return app.status === filter;
  });
  
  // Calculate average time between status changes
  // This is just a placeholder calculation - in a real app, you would track status change timestamps
  const calculateAverageResponseTimes = () => {
    const companies: Record<string, number> = {};
    
    applications.forEach(app => {
      if (!companies[app.companyName]) {
        // Random number for demo purposes - in real app use actual dates
        companies[app.companyName] = Math.floor(Math.random() * 10) + 1;
      }
    });
    
    return Object.entries(companies).map(([company, days]) => ({ company, days }));
  };
  
  const avgResponseTimes = calculateAverageResponseTimes();

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Analytics Dashboard</Text>
      
      {error && <Text style={styles.errorText}>{error}</Text>}
      
      <View style={styles.filterRow}>
        {['All', 'Applied', 'Interview', 'Offer', 'Rejected'].map((item) => (
          <TouchableOpacity 
            key={item} 
            style={[styles.filterButton, filter === item && styles.filterButtonSelected]}
            onPress={() => setFilter(item)}
          >
            <Text style={filter === item ? styles.filterTextSelected : styles.filterText}>{item}</Text>
          </TouchableOpacity>
        ))}
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Application Status Overview</Text>
        <View style={styles.statsRow}>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{applications.filter(a => a.status === 'Applied').length}</Text>
            <Text style={styles.statLabel}>Applied</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{applications.filter(a => a.status === 'Interview').length}</Text>
            <Text style={styles.statLabel}>Interviews</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{applications.filter(a => a.status === 'Offer').length}</Text>
            <Text style={styles.statLabel}>Offers</Text>
          </View>
          <View style={styles.statBox}>
            <Text style={styles.statNumber}>{applications.filter(a => a.status === 'Rejected').length}</Text>
            <Text style={styles.statLabel}>Rejected</Text>
          </View>
        </View>
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Applications</Text>
        {filteredApplications.length === 0 ? (
          <Text style={styles.emptyText}>No applications found</Text>
        ) : (
          <FlatList
            data={filteredApplications.slice(0, 5)}
            keyExtractor={item => item.id}
            renderItem={({ item }) => (
              <View style={styles.appRow}>
                <Text style={styles.appCompany}>{item.companyName}</Text>
                <Text>{item.status}</Text>
                <Text>{item.applicationDate}</Text>
              </View>
            )}
          />
        )}
      </View>
      
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Average Response Time</Text>
        {avgResponseTimes.length === 0 ? (
          <Text style={styles.emptyText}>No data available</Text>
        ) : (
          avgResponseTimes.map((item, idx) => (
            <Text key={idx} style={styles.responseTimeText}>{item.company}: {item.days} days</Text>
          ))
        )}
      </View>
    </View>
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
    marginBottom: 24,
    alignSelf: 'center',
  },
  section: {
    marginBottom: 24,
    backgroundColor: '#f9f9f9',
    borderRadius: 8,
    padding: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
    marginBottom: 12,
    fontSize: 16,
  },
  appRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  appCompany: {
    fontWeight: 'bold',
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 24,
    flexWrap: 'wrap',
    gap: 8,
  },
  filterButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 4,
  },
  filterButtonSelected: {
    backgroundColor: '#007AFF',
  },
  filterText: {
    color: '#333',
  },
  filterTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 16,
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  statLabel: {
    fontSize: 12,
    color: '#555',
  },
  responseTimeText: {
    paddingVertical: 4,
  },
  emptyText: {
    fontStyle: 'italic',
    color: '#888',
    alignSelf: 'center',
    marginVertical: 10,
  },
  errorText: {
    color: 'red',
    marginBottom: 16,
    textAlign: 'center',
  },
}); 