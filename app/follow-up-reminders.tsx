import { useState } from 'react';
import { Button, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const placeholderReminders = [
  { id: '1', text: 'Follow up with Amazon on May 10', details: 'Details: Lorem ipsum' },
  { id: '2', text: 'Call client for project update', details: 'Details: Lorem ipsum' },
];

export default function FollowUpRemindersScreen() {
  const [reminders, setReminders] = useState(placeholderReminders);

  return (
    <View style={styles.container}>
      <Text style={styles.header}>Follow-Up Reminders</Text>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Reminders</Text>
        <FlatList
          data={reminders}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.reminderRow}>
              <Text style={styles.reminderText}>{item.text}</Text>
              <Text style={styles.reminderDetails}>{item.details}</Text>
              <TouchableOpacity style={styles.completeButton}>
                <Text style={styles.completeButtonText}>Mark as Done</Text>
              </TouchableOpacity>
            </View>
          )}
        />
        <Button title="Add New Reminder" onPress={() => {}} />
      </View>
      <View style={styles.tabRow}>
        <TouchableOpacity style={styles.tabButton}>
          <Text style={styles.tabButtonText}>Calendar</Text>
        </TouchableOpacity>
        <TouchableOpacity style={styles.tabButton}>
          <Text style={styles.tabButtonText}>Notes</Text>
        </TouchableOpacity>
      </View>
      <View style={styles.section}>
        <Text>Calendar/Notes section placeholder</Text>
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
  reminderRow: {
    marginBottom: 16,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 12,
    borderWidth: 1,
    borderColor: '#ccc',
  },
  reminderText: {
    fontWeight: 'bold',
    marginBottom: 4,
  },
  reminderDetails: {
    color: '#555',
    marginBottom: 8,
  },
  completeButton: {
    alignSelf: 'flex-end',
    backgroundColor: '#007AFF',
    borderRadius: 16,
    paddingVertical: 4,
    paddingHorizontal: 12,
  },
  completeButtonText: {
    color: '#fff',
    fontWeight: 'bold',
  },
  tabRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 16,
    gap: 16,
  },
  tabButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 24,
    marginHorizontal: 8,
  },
  tabButtonText: {
    fontWeight: 'bold',
    color: '#333',
  },
}); 