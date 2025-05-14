import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { User } from 'firebase/auth';
import { deleteDoc, doc, getDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebase';
import { useAuth } from '../AuthContext';

export default function ApplicationDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { user } = useAuth() as { user: User | null, loading: boolean };
  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const fetchApplication = async () => {
      if (!id || !user) return;
      
      try {
        const docRef = doc(db, 'applications', id as string);
        const docSnap = await getDoc(docRef);
        
        if (docSnap.exists()) {
          const data = docSnap.data();
          // Check if this application belongs to the current user
          if (data.userId === user.uid) {
            setApplication({ id: docSnap.id, ...data });
          } else {
            setError('You do not have permission to view this application');
          }
        } else {
          setError('Application not found');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to fetch application details');
      } finally {
        setLoading(false);
      }
    };

    fetchApplication();
  }, [id, user]);

  const handleDelete = async () => {
    Alert.alert(
      'Confirm Delete',
      'Are you sure you want to delete this application? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              await deleteDoc(doc(db, 'applications', id as string));
              router.back();
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to delete application');
              setLoading(false);
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading application details...</Text>
      </View>
    );
  }

  if (error) {
    return (
      <View style={styles.centered}>
        <Ionicons name="alert-circle" size={60} color="#FF6347" />
        <Text style={styles.errorText}>{error}</Text>
        <TouchableOpacity style={styles.goBackButton} onPress={() => router.back()}>
          <Text style={styles.goBackText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  if (!application) {
    return (
      <View style={styles.centered}>
        <Ionicons name="document-text-outline" size={60} color="#ccc" />
        <Text style={styles.emptyText}>Application not found</Text>
        <TouchableOpacity style={styles.goBackButton} onPress={() => router.back()}>
          <Text style={styles.goBackText}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <ScrollView style={styles.scrollView}>
        <View style={styles.header}>
          <Text style={styles.companyName}>{application.companyName}</Text>
          <View style={[styles.statusBadge, getStatusStyle(application.status)]}>
            <Text style={styles.statusText}>{application.status}</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Job Details</Text>
          <View style={styles.detailRow}>
            <Ionicons name="briefcase-outline" size={20} color="#a1a1a6" />
            <Text style={styles.detailLabel}>Position:</Text>
            <Text style={styles.detailText}>{application.jobTitle || 'Not specified'}</Text>
          </View>
          
          <View style={styles.detailRow}>
            <Ionicons name="calendar-outline" size={20} color="#a1a1a6" />
            <Text style={styles.detailLabel}>Applied on:</Text>
            <Text style={styles.detailText}>{application.applicationDate || 'Not specified'}</Text>
          </View>

          {application.jobLink && (
            <View style={styles.detailRow}>
              <Ionicons name="link-outline" size={20} color="#a1a1a6" />
              <Text style={styles.detailLabel}>Job URL:</Text>
              <Text style={[styles.detailText, styles.linkText]}>{application.jobLink}</Text>
            </View>
          )}
        </View>

        {application.notes && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Notes</Text>
            <Text style={styles.notesText}>{application.notes}</Text>
          </View>
        )}

        <TouchableOpacity style={styles.deleteButton} onPress={handleDelete}>
          <Ionicons name="trash-outline" size={20} color="#FF6347" />
          <Text style={styles.deleteButtonText}>Delete Application</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

function getStatusStyle(status: string) {
  switch (status) {
    case 'Applied':
      return { backgroundColor: '#4CAF50' };
    case 'Interview':
      return { backgroundColor: '#2196F3' };
    case 'Offer':
      return { backgroundColor: '#9C27B0' };
    case 'Rejected':
      return { backgroundColor: '#F44336' };
    default:
      return { backgroundColor: '#607D8B' };
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  scrollView: {
    flex: 1,
    padding: 16,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121212',
    padding: 20,
  },
  loadingText: {
    marginTop: 12,
    color: '#a1a1a6',
    fontSize: 16,
  },
  errorText: {
    marginTop: 12,
    color: '#FF6347',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  emptyText: {
    marginTop: 12,
    color: '#a1a1a6',
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 20,
  },
  goBackButton: {
    paddingVertical: 10,
    paddingHorizontal: 20,
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    marginTop: 16,
  },
  goBackText: {
    color: '#007AFF',
    fontSize: 16,
    fontWeight: '500',
  },
  header: {
    marginBottom: 24,
    alignItems: 'flex-start',
  },
  companyName: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#f5f5f7',
    marginBottom: 8,
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 16,
    marginBottom: 8,
  },
  statusText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  section: {
    backgroundColor: '#1e1e1e',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#f5f5f7',
    marginBottom: 16,
  },
  detailRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  detailLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#a1a1a6',
    marginLeft: 8,
    width: 90,
  },
  detailText: {
    flex: 1,
    fontSize: 14,
    color: '#f5f5f7',
  },
  linkText: {
    color: '#007AFF',
  },
  notesText: {
    fontSize: 14,
    color: '#d1d1d6',
    lineHeight: 20,
  },
  deleteButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 8,
    paddingVertical: 12,
    marginTop: 8,
    marginBottom: 30,
  },
  deleteButtonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#FF6347',
    marginLeft: 8,
  },
}); 