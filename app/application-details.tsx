import { useLocalSearchParams, useRouter } from 'expo-router';
import { deleteDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Button, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { db } from '../firebase';

export default function ApplicationDetailsScreen() {
  const params = useLocalSearchParams();
  const applicationId = params.id as string;
  const router = useRouter();
  
  const [application, setApplication] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState('');
  const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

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

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Application Details</Text>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Company Information</Text>
        <Text>Company Name: {application.companyName}</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Job Details</Text>
        <Text>Job Title: {application.jobTitle}</Text>
        <Text>Date Applied: {application.applicationDate}</Text>
        {application.jobLink && <Text>Job Link: {application.jobLink}</Text>}
        {application.notes && <Text>Notes: {application.notes}</Text>}
        <Text>Status:</Text>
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
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Attached Files</Text>
        <View style={styles.fileRow}>
          <View style={styles.fileBox}>
            <Text>Resume File</Text>
            <Text style={styles.fileStatus}>Resume Received</Text>
          </View>
          <View style={styles.fileBox}>
            <Text>Offer Letter</Text>
            <Text style={styles.fileStatusPending}>Pending</Text>
          </View>
        </View>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Follow-Up Reminder</Text>
        <Text>Select Date: [Date Picker Placeholder]</Text>
      </View>
      <View style={styles.buttonRow}>
        <Button title="Delete Application" color="#d9534f" onPress={handleDeleteApplication} />
        <Button title="Back to Dashboard" onPress={() => router.back()} />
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
    alignItems: 'center',
    justifyContent: 'center',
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
    marginBottom: 8,
    fontSize: 16,
  },
  statusRow: {
    flexDirection: 'row',
    gap: 8,
    marginTop: 8,
  },
  statusButton: {
    paddingVertical: 6,
    paddingHorizontal: 14,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#ccc',
    backgroundColor: '#f0f0f0',
    marginRight: 8,
  },
  statusButtonSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  statusText: {
    color: '#333',
  },
  statusTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  fileRow: {
    flexDirection: 'row',
    gap: 16,
    marginTop: 8,
  },
  fileBox: {
    flex: 1,
    backgroundColor: '#fff',
    borderWidth: 1,
    borderColor: '#ccc',
    borderRadius: 8,
    padding: 12,
    alignItems: 'center',
  },
  fileStatus: {
    color: 'green',
    marginTop: 4,
    fontWeight: 'bold',
  },
  fileStatusPending: {
    color: '#d9534f',
    marginTop: 4,
    fontWeight: 'bold',
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 16,
    marginTop: 16,
  },
}); 