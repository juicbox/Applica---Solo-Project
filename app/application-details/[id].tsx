import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { deleteDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebase';

const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

export default function ApplicationDetailsScreen() {
  const params = useLocalSearchParams();
  const applicationId = params.id as string;
  const router = useRouter();
  
  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');

  useEffect(() => {
    const fetchApplicationDetails = async () => {
      if (!applicationId) return;
      
      try {
        const docRef = doc(db, 'applications', applicationId);
        const docSnapshot = await getDoc(docRef);
        
        if (docSnapshot.exists()) {
          const data = docSnapshot.data();
          setApplication(data);
          setStatus(data.status || 'Applied');
        } else {
          Alert.alert('Error', 'Application not found');
          router.back();
        }
      } catch (error: any) {
        Alert.alert('Error', error.message || 'Failed to fetch application details');
      } finally {
        setLoading(false);
      }
    };

    fetchApplicationDetails();
  }, [applicationId]);

  const handleStatusChange = async (newStatus: string) => {
    try {
      const docRef = doc(db, 'applications', applicationId);
      await updateDoc(docRef, { status: newStatus });
      setStatus(newStatus);
      Alert.alert('Success', 'Application status updated');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to update status');
    }
  };

  const handleDeleteApplication = async () => {
    Alert.alert(
      'Confirm Deletion',
      'Are you sure you want to delete this application?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete', 
          style: 'destructive',
          onPress: async () => {
            try {
              const docRef = doc(db, 'applications', applicationId);
              await deleteDoc(docRef);
              Alert.alert('Success', 'Application deleted successfully');
              router.back();
            } catch (error: any) {
              Alert.alert('Error', error.message || 'Failed to delete application');
            }
          }
        }
      ]
    );
  };

  if (loading) {
    return (
      <View style={[styles.container, styles.centered]}>
        <ActivityIndicator size="large" color="#007AFF" />
      </View>
    );
  }

  if (!application) {
    return (
      <View style={[styles.container, styles.centered]}>
        <Text>Application not found</Text>
      </View>
    );
  }

  const getFormattedDate = (dateString: string) => {
    if (!dateString) return 'N/A';
    
    const date = new Date(dateString);
    if (isNaN(date.getTime())) return dateString;
    
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity 
          style={styles.backButton} 
          onPress={() => router.back()}
        >
          <Ionicons name="arrow-back" size={24} color="#007AFF" />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Application Details</Text>
        <View style={{width: 24}} />
      </View>
      
      <View style={styles.companyHeader}>
        <View style={styles.companyIconContainer}>
          <Text style={styles.companyInitial}>{application.companyName?.[0]?.toUpperCase() || '?'}</Text>
        </View>
        <View style={styles.companyInfo}>
          <Text style={styles.companyName}>{application.companyName}</Text>
          <Text style={styles.jobTitle}>{application.jobTitle}</Text>
        </View>
      </View>
      
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="calendar-outline" size={20} color="#007AFF" />
          <Text style={styles.sectionTitle}>Application Details</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Date Applied:</Text>
          <Text style={styles.detailValue}>{getFormattedDate(application.applicationDate)}</Text>
        </View>
        <View style={styles.detailRow}>
          <Text style={styles.detailLabel}>Status:</Text>
          <View style={styles.statusPill}>
            <Text style={styles.statusText}>{status}</Text>
          </View>
        </View>
        {application.jobLink && (
          <View style={styles.detailRow}>
            <Text style={styles.detailLabel}>Job Link:</Text>
            <Text style={styles.detailValue} numberOfLines={1} ellipsizeMode="tail">
              {application.jobLink}
            </Text>
          </View>
        )}
      </View>
      
      {application.notes && (
        <View style={styles.section}>
          <View style={styles.sectionHeader}>
            <Ionicons name="document-text-outline" size={20} color="#007AFF" />
            <Text style={styles.sectionTitle}>Notes</Text>
          </View>
          <Text style={styles.notesText}>{application.notes}</Text>
        </View>
      )}
      
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name="options-outline" size={20} color="#007AFF" />
          <Text style={styles.sectionTitle}>Update Status</Text>
        </View>
        <View style={styles.statusRow}>
          {STATUS_OPTIONS.map(option => (
            <TouchableOpacity
              key={option}
              style={[styles.statusButton, status === option && styles.statusButtonSelected]}
              onPress={() => handleStatusChange(option)}
            >
              <Text style={status === option ? styles.statusTextSelected : styles.statusText}>{option}</Text>
            </TouchableOpacity>
          ))}
        </View>
      </View>
      
      <TouchableOpacity 
        style={styles.deleteButton}
        onPress={handleDeleteApplication}
      >
        <Ionicons name="trash-outline" size={18} color="#fff" style={styles.deleteIcon} />
        <Text style={styles.deleteButtonText}>Delete Application</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centered: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  backButton: {
    padding: 4,
  },
  companyHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#fff',
    padding: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  companyIconContainer: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 16,
  },
  companyInitial: {
    color: '#fff',
    fontSize: 24,
    fontWeight: 'bold',
  },
  companyInfo: {
    flex: 1,
  },
  companyName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 4,
  },
  jobTitle: {
    fontSize: 16,
    color: '#666',
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginHorizontal: 16,
    marginTop: 16,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  sectionTitle: {
    fontWeight: '600',
    fontSize: 16,
    color: '#333',
    marginLeft: 8,
  },
  detailRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  detailLabel: {
    fontSize: 14,
    color: '#666',
    flex: 1,
  },
  detailValue: {
    fontSize: 14,
    fontWeight: '500',
    color: '#333',
    flex: 2,
    textAlign: 'right',
  },
  statusPill: {
    backgroundColor: '#e6f3ff',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 16,
  },
  statusText: {
    color: '#007AFF',
    fontWeight: '600',
    fontSize: 14,
  },
  statusRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  statusButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ddd',
    backgroundColor: '#f8f9fa',
  },
  statusButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  statusTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  notesText: {
    fontSize: 14,
    color: '#555',
    lineHeight: 20,
  },
  deleteButton: {
    backgroundColor: '#FF6347',
    borderRadius: 8,
    paddingVertical: 12,
    paddingHorizontal: 20,
    marginHorizontal: 16,
    marginTop: 24,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  deleteIcon: {
    marginRight: 8,
  },
}); 