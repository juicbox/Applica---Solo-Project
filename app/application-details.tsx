import { useState } from 'react';
import { Button, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

export default function ApplicationDetailsScreen() {
  // Placeholder data
  const [status, setStatus] = useState('Applied');
  const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Application Details</Text>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Company Information</Text>
        <Text>Company Name: XYZ Corp</Text>
        <Text>Company Logo: [Logo Placeholder]</Text>
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Job Details</Text>
        <Text>Job Title: Developer</Text>
        <Text>Date Applied: 2023-01-15</Text>
        <Text>Status:</Text>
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
        <Button title="Delete Application" color="#d9534f" onPress={() => {}} />
        <Button title="Set Follow-Up Reminder" onPress={() => {}} />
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