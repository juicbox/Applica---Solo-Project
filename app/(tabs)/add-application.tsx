import { useRouter } from 'expo-router';
import { addDoc, collection, Timestamp } from 'firebase/firestore';
import { useState } from 'react';
import { ActivityIndicator, Alert, Button, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../../firebase';

const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

export default function AddApplicationScreen() {
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [applicationDate, setApplicationDate] = useState('');
  const [jobLink, setJobLink] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('Applied');
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  const handleSave = async () => {
    if (!companyName || !jobTitle || !applicationDate) {
      Alert.alert('Missing Fields', 'Please fill in all required fields.');
      return;
    }
    setLoading(true);
    try {
      const user = auth.currentUser;
      if (!user) throw new Error('User not authenticated');
      await addDoc(collection(db, 'applications'), {
        userId: user.uid,
        companyName,
        jobTitle,
        applicationDate: applicationDate || Timestamp.now().toDate().toISOString().slice(0, 10),
        jobLink,
        notes,
        status,
        createdAt: Timestamp.now(),
      });
      router.push('/dashboard');
    } catch (error: any) {
      Alert.alert('Error', error.message || 'Failed to save application.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Add New Application</Text>
      <TextInput
        style={styles.input}
        placeholder="Company Name"
        value={companyName}
        onChangeText={setCompanyName}
      />
      <TextInput
        style={styles.input}
        placeholder="Job Title"
        value={jobTitle}
        onChangeText={setJobTitle}
      />
      <TextInput
        style={styles.input}
        placeholder="Application Date (YYYY-MM-DD)"
        value={applicationDate}
        onChangeText={setApplicationDate}
      />
      <TextInput
        style={styles.input}
        placeholder="Job Link"
        value={jobLink}
        onChangeText={setJobLink}
      />
      <TextInput
        style={[styles.input, { height: 80 }]}
        placeholder="Notes (max 500 characters)"
        value={notes}
        onChangeText={setNotes}
        multiline
        maxLength={500}
      />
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
      {loading ? (
        <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 16 }} />
      ) : (
        <Button title="Save" onPress={handleSave} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff',
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 24,
  },
  input: {
    width: '100%',
    height: 48,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
    marginBottom: 16,
    fontSize: 16,
    backgroundColor: '#f9f9f9',
  },
  label: {
    alignSelf: 'flex-start',
    fontWeight: 'bold',
    marginBottom: 8,
  },
  statusRow: {
    flexDirection: 'row',
    marginBottom: 24,
    gap: 8,
  },
  statusButton: {
    paddingVertical: 8,
    paddingHorizontal: 16,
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
}); 