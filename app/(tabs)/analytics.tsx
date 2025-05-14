import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { collection, getDocs, query, where } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Dimensions, FlatList, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebase';
import { useAuth } from '../AuthContext';

// Status colors for visual representation
const STATUS_COLORS = {
  Applied: ['#4CAF50', '#2E7D32'] as const,
  Interview: ['#2196F3', '#1565C0'] as const,
  Offer: ['#9C27B0', '#6A1B9A'] as const,
  Rejected: ['#F44336', '#C62828'] as const,
  All: ['#607D8B', '#455A64'] as const,
};

// Screen dimensions for responsive design
const { width: screenWidth } = Dimensions.get('window');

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
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading analytics...</Text>
      </View>
    );
  }
  
  // Filter applications based on selected filter
  const filteredApplications = applications.filter(app => {
    if (filter === 'All') return true;
    return app.status === filter;
  });
  
  // Calculate average time between status changes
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
  
  // Calculate success rate
  const successRate = applications.length > 0 
    ? Math.round((applications.filter(a => a.status === 'Offer').length / applications.length) * 100) 
    : 0;
  
  // Calculate interview conversion rate
  const interviewCount = applications.filter(a => a.status === 'Interview' || a.status === 'Offer' || a.status === 'Rejected').length;
  const interviewConversionRate = interviewCount > 0
    ? Math.round((applications.filter(a => a.status === 'Offer').length / interviewCount) * 100)
    : 0;

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Analytics Dashboard</Text>
        <Text style={styles.headerSubtitle}>Track your job search performance</Text>
      </View>
      
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#fff" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
      
      <ScrollView 
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        <View style={styles.filterRow}>
          {['All', 'Applied', 'Interview', 'Offer', 'Rejected'].map((item) => (
            <TouchableOpacity 
              key={item} 
              style={[styles.filterButton, filter === item && styles.filterButtonSelected]}
              onPress={() => setFilter(item)}
            >
              <LinearGradient
                colors={filter === item ? STATUS_COLORS[item as keyof typeof STATUS_COLORS] : ['#2a2a2a', '#1e1e1e']}
                style={styles.filterGradient}
                start={{ x: 0, y: 0 }}
                end={{ x: 1, y: 0 }}
              >
                <Text style={filter === item ? styles.filterTextSelected : styles.filterText}>{item}</Text>
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>
        
        {/* Key Metrics Section */}
        <View style={styles.metricsRow}>
          <View style={[styles.metricCard, styles.totalApplications]}>
            <LinearGradient
              colors={['#6a11cb', '#2575fc']}
              style={styles.metricGradient}
            >
              <View style={styles.metricIconContainer}>
                <Ionicons name="briefcase" size={24} color="#fff" />
              </View>
              <Text style={styles.metricNumber}>{applications.length}</Text>
              <Text style={styles.metricLabel}>Total Applications</Text>
            </LinearGradient>
          </View>
          
          <View style={[styles.metricCard, styles.successRate]}>
            <LinearGradient
              colors={['#FF9800', '#F57C00']}
              style={styles.metricGradient}
            >
              <View style={styles.metricIconContainer}>
                <Ionicons name="trending-up" size={24} color="#fff" />
              </View>
              <Text style={styles.metricNumber}>{successRate}%</Text>
              <Text style={styles.metricLabel}>Success Rate</Text>
            </LinearGradient>
          </View>
          
          <View style={[styles.metricCard, styles.interviewRate]}>
            <LinearGradient
              colors={['#00BCD4', '#0097A7']}
              style={styles.metricGradient}
            >
              <View style={styles.metricIconContainer}>
                <Ionicons name="people" size={24} color="#fff" />
              </View>
              <Text style={styles.metricNumber}>{interviewConversionRate}%</Text>
              <Text style={styles.metricLabel}>Interview Conversion</Text>
            </LinearGradient>
          </View>
        </View>
        
        {/* Status Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="stats-chart" size={20} color="#d1d1d6" />
            <Text style={styles.sectionTitle}>Application Status</Text>
          </View>
          
          <View style={styles.statsRow}>
            {['Applied', 'Interview', 'Offer', 'Rejected'].map((status) => {
              const count = applications.filter(a => a.status === status).length;
              const percentage = applications.length > 0 
                ? Math.round((count / applications.length) * 100) 
                : 0;
              
              return (
                <View key={status} style={styles.statBox}>
                  <View style={[styles.statCircle, { borderColor: STATUS_COLORS[status as keyof typeof STATUS_COLORS][0] }]}>
                    <Text style={[styles.statNumber, { color: STATUS_COLORS[status as keyof typeof STATUS_COLORS][0] }]}>{count}</Text>
                    <View style={[styles.percentageBadge, { backgroundColor: STATUS_COLORS[status as keyof typeof STATUS_COLORS][0] }]}>
                      <Text style={styles.percentageText}>{percentage}%</Text>
                    </View>
                  </View>
                  <Text style={styles.statLabel}>{status}</Text>
                </View>
              );
            })}
          </View>
        </View>
        
        {/* Recent Applications Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="time" size={20} color="#d1d1d6" />
            <Text style={styles.sectionTitle}>Recent Applications</Text>
          </View>
          
          {filteredApplications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="document-text-outline" size={40} color="#3a3a3a" />
              <Text style={styles.emptyText}>No applications found</Text>
            </View>
          ) : (
            <FlatList
              data={filteredApplications.slice(0, 5)}
              keyExtractor={item => item.id}
              scrollEnabled={false}
              renderItem={({ item }) => (
                <View style={styles.appRow}>
                  <View style={styles.appRowLeft}>
                    <View style={[
                      styles.statusDot, 
                      { backgroundColor: STATUS_COLORS[item.status as keyof typeof STATUS_COLORS][0] }
                    ]} />
                    <View>
                      <Text style={styles.appCompany}>{item.companyName}</Text>
                      <Text style={styles.appPosition}>{item.jobTitle || 'Position not specified'}</Text>
                    </View>
                  </View>
                  <View style={styles.appRowRight}>
                    <View style={[
                      styles.statusBadge, 
                      { backgroundColor: STATUS_COLORS[item.status as keyof typeof STATUS_COLORS][0] }
                    ]}>
                      <Text style={styles.statusText}>{item.status}</Text>
                    </View>
                    <Text style={styles.appDate}>{item.applicationDate}</Text>
                  </View>
                </View>
              )}
            />
          )}
        </View>
        
        {/* Average Response Time Section */}
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="hourglass" size={20} color="#d1d1d6" />
            <Text style={styles.sectionTitle}>Average Response Time</Text>
          </View>
          
          {avgResponseTimes.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="time-outline" size={40} color="#ccc" />
              <Text style={styles.emptyText}>No data available</Text>
            </View>
          ) : (
            <View style={styles.responseTimeContainer}>
              {avgResponseTimes.map((item, idx) => (
                <View key={idx} style={styles.responseTimeRow}>
                  <Text style={styles.companyName}>{item.company}</Text>
                  <View style={styles.daysContainer}>
                    <View style={[styles.daysMeter, { width: `${Math.min(item.days * 10, 100)}%` }]} />
                    <Text style={styles.daysText}>{item.days} days</Text>
                  </View>
                </View>
              ))}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  scrollContent: {
    paddingBottom: 40,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121212',
  },
  loadingText: {
    marginTop: 12,
    color: '#a1a1a6',
    fontSize: 16,
  },
  header: {
    paddingTop: 60,
    paddingBottom: 16,
    paddingHorizontal: 20,
    backgroundColor: '#1e1e1e',
    borderBottomWidth: 1,
    borderBottomColor: '#2a2a2a',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 3,
    elevation: 3,
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f5f5f7',
  },
  headerSubtitle: {
    fontSize: 14,
    color: '#a1a1a6',
    marginTop: 4,
  },
  errorContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6347',
    margin: 16,
    marginTop: 20,
    padding: 12,
    borderRadius: 8,
  },
  errorText: {
    color: '#fff',
    marginLeft: 8,
    flex: 1,
    fontWeight: '500',
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginHorizontal: 16,
    marginTop: 20,
    marginBottom: 16,
  },
  filterButton: {
    borderRadius: 20,
    overflow: 'hidden',
    flex: 1,
    marginHorizontal: 4,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  filterGradient: {
    paddingVertical: 10,
    paddingHorizontal: 0,
    alignItems: 'center',
  },
  filterButtonSelected: {
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
  },
  filterText: {
    color: '#d1d1d6',
    fontSize: 12,
    fontWeight: '500',
  },
  filterTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 20,
  },
  metricCard: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginHorizontal: 4,
    height: 120,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  metricGradient: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    padding: 12,
  },
  totalApplications: {},
  successRate: {},
  interviewRate: {},
  metricIconContainer: {
    marginBottom: 8,
  },
  metricNumber: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#fff',
  },
  metricLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  section: {
    marginHorizontal: 16,
    marginBottom: 20,
    backgroundColor: '#1e1e1e',
    borderRadius: 12,
    padding: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    color: '#d1d1d6',
    marginLeft: 8,
  },
  statsRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  statBox: {
    alignItems: 'center',
    flex: 1,
  },
  statCircle: {
    width: 64,
    height: 64,
    borderRadius: 32,
    borderWidth: 3,
    justifyContent: 'center',
    alignItems: 'center',
    marginBottom: 8,
    backgroundColor: '#2a2a2a',
    position: 'relative',
  },
  statNumber: {
    fontSize: 20,
    fontWeight: 'bold',
  },
  percentageBadge: {
    position: 'absolute',
    bottom: -6,
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
  },
  percentageText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  statLabel: {
    fontSize: 12,
    color: '#a1a1a6',
    fontWeight: '500',
  },
  appRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    padding: 12,
    marginBottom: 10,
    borderLeftWidth: 0,
    borderColor: '#3a3a3a',
  },
  appRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 2,
  },
  appRowRight: {
    alignItems: 'flex-end',
    flex: 1,
  },
  statusDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    marginRight: 10,
  },
  appCompany: {
    fontWeight: 'bold',
    fontSize: 14,
    color: '#f5f5f7',
  },
  appPosition: {
    fontSize: 12,
    color: '#a1a1a6',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
  },
  statusText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: 'bold',
  },
  appDate: {
    fontSize: 11,
    color: '#a1a1a6',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
  },
  emptyText: {
    color: '#a1a1a6',
    marginTop: 10,
    fontSize: 14,
  },
  responseTimeContainer: {
    marginTop: 10,
  },
  responseTimeRow: {
    marginBottom: 12,
  },
  companyName: {
    fontWeight: '600',
    marginBottom: 4,
    fontSize: 14,
    color: '#d1d1d6',
  },
  daysContainer: {
    height: 24,
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    overflow: 'hidden',
    position: 'relative',
  },
  daysMeter: {
    position: 'absolute',
    left: 0,
    top: 0,
    bottom: 0,
    backgroundColor: '#4CAF50',
    borderRadius: 12,
  },
  daysText: {
    position: 'absolute',
    right: 8,
    top: 0,
    bottom: 0,
    textAlignVertical: 'center',
    fontSize: 12,
    fontWeight: 'bold',
    color: '#555',
  },
}); 