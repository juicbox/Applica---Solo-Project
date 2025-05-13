import { useLocalSearchParams, useRouter } from 'expo-router';
import { deleteDoc, doc, getDoc, updateDoc } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Button, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebase';

const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

export default function ApplicationDetailsScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const [app, setApp] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Editable fields
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [applicationDate, setApplicationDate] = useState('');
  const [jobLink, setJobLink] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('Applied');

  useEffect(() => {
    const fetchApp = async () => {
      setLoading(true);
      setError(null);
      try {
        const docRef = doc(db, 'applications', String(id));
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          setApp(data);
          setCompanyName(data.companyName || '');
          setJobTitle(data.jobTitle || '');
          setApplicationDate(data.applicationDate || '');
          setJobLink(data.jobLink || '');
          setNotes(data.notes || '');
          setStatus(data.status || 'Applied');
        } else {
          setError('Application not found.');
        }
      } catch (err: any) {
        setError(err.message || 'Failed to fetch application.');
      } finally {
        setLoading(false);
      }
    };
    if (id) fetchApp();
  }, [id]);

  const handleSave = async () => {
    setSaving(true);
    try {
      const docRef = doc(db, 'applications', String(id));
      await updateDoc(docRef, {
        companyName,
        jobTitle,
        applicationDate,
        jobLink,
        notes,
        status,
      });
      Alert.alert('Success', 'Application updated!');
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update application.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    Alert.alert('Delete Application', 'Are you sure you want to delete this application?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete', style: 'destructive', onPress: async () => {
          setDeleting(true);
          console.log('Attempting to delete application with ID:', id);
          try {
            const docRef = doc(db, 'applications', String(id));
            await deleteDoc(docRef);
            Alert.alert('Deleted', 'Application deleted successfully!', [
              { text: 'OK', onPress: () => router.replace('/dashboard') }
            ]);
          } catch (err: any) {
            console.error('Delete error:', err);
            Alert.alert('Error', err.message || 'Failed to delete application.');
          } finally {
            setDeleting(false);
          }
        }
      }
    ]);
  };

  if (loading) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#007AFF" /></View>;
  }
  if (error) {
    return <View style={styles.centered}><Text style={{ color: 'red' }}>{error}</Text></View>;
  }
  if (!app) {
    return null;
  }

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Application Details</Text>
      <TextInput style={styles.input} value={companyName} onChangeText={setCompanyName} placeholder="Company Name" />
      <TextInput style={styles.input} value={jobTitle} onChangeText={setJobTitle} placeholder="Job Title" />
      <TextInput style={styles.input} value={applicationDate} onChangeText={setApplicationDate} placeholder="Application Date (YYYY-MM-DD)" />
      <TextInput style={styles.input} value={jobLink} onChangeText={setJobLink} placeholder="Job Link" />
      <TextInput style={[styles.input, { height: 80 }]} value={notes} onChangeText={setNotes} placeholder="Notes" multiline maxLength={500} />
      <Text style={styles.label}>Status:</Text>
      <View style={styles.statusRow}>
        {STATUS_OPTIONS.map(option => (
          <TouchableOpacity
            key={option}
            style={[styles.statusButton, status === option && styles.statusButtonSelected]}
            onPress={() => setStatus(option)}
          >
            <Text style={status === option ? styles.statusTextSelected : styles.statusText}>{option}</Text>
          </TouchableOpacity>
        ))}
      </View>
      <Button title={saving ? 'Saving...' : 'Save Changes'} onPress={handleSave} disabled={saving} />
      <Button title={deleting ? 'Deleting...' : 'Delete Application'} color="#d9534f" onPress={handleDelete} disabled={deleting} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#fff', padding: 20 },
  centered: { flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#fff' },
  header: { fontSize: 24, fontWeight: 'bold', marginBottom: 24, alignSelf: 'center' },
  input: { width: '100%', height: 48, borderColor: '#ccc', borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, marginBottom: 16, fontSize: 16, backgroundColor: '#f9f9f9' },
  label: { alignSelf: 'flex-start', fontWeight: 'bold', marginBottom: 8 },
  statusRow: { flexDirection: 'row', marginBottom: 24, gap: 8 },
  statusButton: { paddingVertical: 8, paddingHorizontal: 16, borderRadius: 20, borderWidth: 1, borderColor: '#ccc', backgroundColor: '#f0f0f0', marginRight: 8 },
  statusButtonSelected: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  statusText: { color: '#333' },
  statusTextSelected: { color: '#fff', fontWeight: 'bold' },
}); 