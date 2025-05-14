import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { addDoc, collection, deleteDoc, doc, getDocs, query, Timestamp, updateDoc, where } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, FlatList, Image, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebase';
import { useAuth } from '../AuthContext';

// Reminder categories with their icons and colors
const REMINDER_CATEGORIES = [
  { id: 'interview', label: 'Interview', icon: 'calendar' as const, color: '#4CAF50' },
  { id: 'deadline', label: 'Deadline', icon: 'alarm' as const, color: '#FF6347' },
  { id: 'followup', label: 'Follow Up', icon: 'chatbubbles' as const, color: '#2196F3' },
  { id: 'general', label: 'General', icon: 'bookmark' as const, color: '#9C27B0' },
];

export default function FollowUpRemindersScreen() {
  const { user } = useAuth() as { user: any, loading: boolean };
  const [reminders, setReminders] = useState<any[]>([]);
  const [completedReminders, setCompletedReminders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalVisible, setModalVisible] = useState(false);
  const [newReminderText, setNewReminderText] = useState('');
  const [newReminderDetails, setNewReminderDetails] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [showTrash, setShowTrash] = useState(false);
  
  // New state for date, category and importance
  const [reminderDate, setReminderDate] = useState(new Date());
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [selectedCategory, setSelectedCategory] = useState(REMINDER_CATEGORIES[2].id); // Default to 'followup'
  const [isImportant, setIsImportant] = useState(false);
  
  useFocusEffect(
    React.useCallback(() => {
      const fetchReminders = async () => {
        if (!user) return;
        setLoading(true);
        setError(null);
        try {
          // Fetch active reminders
          const activeQuery = query(
            collection(db, 'reminders'), 
            where('userId', '==', user.uid),
            where('completed', '==', false)
          );
          const activeSnapshot = await getDocs(activeQuery);
          const activeList = activeSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setReminders(activeList);
          
          // Fetch completed reminders for trash
          const completedQuery = query(
            collection(db, 'reminders'), 
            where('userId', '==', user.uid),
            where('completed', '==', true)
          );
          const completedSnapshot = await getDocs(completedQuery);
          const completedList = completedSnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setCompletedReminders(completedList);
        } catch (err: any) {
          setError(err.message || 'Failed to fetch reminders');
        } finally {
          setLoading(false);
        }
      };

      fetchReminders();
    }, [user])
  );

  const handleAddReminder = async () => {
    if (!newReminderText.trim()) {
      Alert.alert('Error', 'Please enter reminder text');
      return;
    }

    setLoading(true);
    try {
      const category = REMINDER_CATEGORIES.find(cat => cat.id === selectedCategory) || REMINDER_CATEGORIES[2];
      console.log('Saving reminder:', {
        userId: user.uid,
        text: newReminderText,
        details: newReminderDetails,
        completed: false,
        createdAt: Timestamp.now(),
        reminderDate,
        category: selectedCategory,
        categoryLabel: category.label,
        categoryColor: category.color,
        isImportant,
        color: category.color,
      });
      const reminderData = {
        userId: user.uid,
        text: newReminderText,
        details: newReminderDetails,
        completed: false,
        createdAt: Timestamp.now(),
        reminderDate: Timestamp.fromDate(reminderDate),
        category: selectedCategory,
        categoryLabel: category.label,
        categoryColor: category.color,
        isImportant: isImportant,
        color: category.color,
      };

      await addDoc(collection(db, 'reminders'), reminderData);
      
      // Refresh reminders
      const q = query(
        collection(db, 'reminders'), 
        where('userId', '==', user.uid),
        where('completed', '==', false)
      );
      const querySnapshot = await getDocs(q);
      const remindersList = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
      setReminders(remindersList);
      
      // Reset form and close modal
      resetForm();
      
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to add reminder');
    } finally {
      setLoading(false);
    }
  };
  
  const resetForm = () => {
    setNewReminderText('');
    setNewReminderDetails('');
    setReminderDate(new Date());
    setSelectedCategory(REMINDER_CATEGORIES[2].id);
    setIsImportant(false);
    setModalVisible(false);
  };

  const handleMarkAsDone = async (id: string) => {
    try {
      // Update the reminder as completed instead of deleting
      await updateDoc(doc(db, 'reminders', id), { 
        completed: true,
        completedAt: Timestamp.now()
      });
      
      // Move from active to completed
      const reminder = reminders.find(r => r.id === id);
      setReminders(reminders.filter(r => r.id !== id));
      if (reminder) {
        setCompletedReminders([...completedReminders, {...reminder, completed: true}]);
      }
      
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to update reminder');
    }
  };
  
  const handleDeleteForever = async (id: string) => {
    try {
      await deleteDoc(doc(db, 'reminders', id));
      setCompletedReminders(completedReminders.filter(r => r.id !== id));
    } catch (err: any) {
      Alert.alert('Error', err.message || 'Failed to delete reminder');
    }
  };
  
  const handleEmptyTrash = async () => {
    if (completedReminders.length === 0) return;
    
    Alert.alert(
      'Empty Trash',
      'Are you sure you want to permanently delete all completed reminders?',
      [
        { text: 'Cancel', style: 'cancel' },
        { 
          text: 'Empty Trash', 
          style: 'destructive',
          onPress: async () => {
            try {
              setLoading(true);
              // Delete all completed reminders
              const batch = completedReminders.map(reminder => 
                deleteDoc(doc(db, 'reminders', reminder.id))
              );
              await Promise.all(batch);
              setCompletedReminders([]);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'Failed to empty trash');
            } finally {
              setLoading(false);
            }
          } 
        }
      ]
    );
  };
  
  const getFormattedDate = (timestamp: any, format: 'short' | 'full' = 'full') => {
    if (!timestamp) return '';
    const date = timestamp.toDate ? timestamp.toDate() : new Date(timestamp);
    
    if (format === 'short') {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    }
    
    return date.toLocaleDateString('en-US', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };
  
  const handleDateChange = (event: any, selectedDate?: Date) => {
    const currentDate = selectedDate || reminderDate;
    setShowDatePicker(Platform.OS === 'ios');
    setReminderDate(currentDate);
  };

  if (loading && reminders.length === 0 && completedReminders.length === 0) {
    return <View style={styles.centered}><ActivityIndicator size="large" color="#007AFF" /></View>;
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Reminders</Text>
        <View style={styles.headerButtons}>
          <TouchableOpacity 
            style={[styles.iconButton, showTrash ? styles.activeButton : {}]} 
            onPress={() => setShowTrash(!showTrash)}
          >
            <Ionicons name="trash-outline" size={22} color={showTrash ? "#fff" : "#555"} />
          </TouchableOpacity>
          <TouchableOpacity 
            style={styles.addButton} 
            onPress={() => setModalVisible(true)}
          >
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        </View>
      </View>
      
      {error && <Text style={styles.errorText}>{error}</Text>}
      
      {!showTrash ? (
        <>
          <View style={styles.reminderHeader}>
            <Ionicons name="list" size={20} color="#007AFF" />
            <Text style={styles.reminderHeaderText}>Active Reminders</Text>
          </View>
          
          {reminders.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Image 
                source={require('../../assets/images/icon.png')} 
                style={styles.emptyImage}
              />
              <Text style={styles.emptyText}>No active reminders</Text>
              <Text style={styles.emptySubtext}>Tap the + button to add your first reminder</Text>
            </View>
          ) : (
            <FlatList
              data={reminders}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <View style={[styles.reminderCard, 
                  { borderLeftColor: item.color || '#007AFF' },
                  item.isImportant && styles.importantCard
                ]}>
                  {item.isImportant && (
                    <View style={styles.importantBadge}>
                      <Ionicons name="alert" size={12} color="#fff" />
                    </View>
                  )}
                  <View style={styles.reminderContent}>
                    <View style={styles.reminderHeader}>
                      <View style={styles.categoryPill}>
                        <Ionicons 
                          name={(REMINDER_CATEGORIES.find(cat => cat.id === item.category)?.icon || 'bookmark') as any} 
                          size={12} 
                          color={item.categoryColor || '#007AFF'} 
                        />
                        <Text style={[styles.categoryText, {color: item.categoryColor || '#007AFF'}]}>
                          {item.categoryLabel || 'Reminder'}
                        </Text>
                      </View>
                      <Text style={styles.dateText}>
                        {getFormattedDate(item.reminderDate, 'short')}
                      </Text>
                    </View>
                    <Text style={styles.reminderText}>{item.text}</Text>
                    {item.details ? <Text style={styles.reminderDetails}>{item.details}</Text> : null}
                    <Text style={styles.reminderDate}>
                      <Ionicons name="time-outline" size={12} color="#888" /> 
                      Created {getFormattedDate(item.createdAt, 'short')}
                    </Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.completeButton}
                    onPress={() => handleMarkAsDone(item.id)}
                  >
                    <Ionicons name="checkmark-circle" size={24} color="#4CAF50" />
                  </TouchableOpacity>
                </View>
              )}
              contentContainerStyle={styles.listContent}
            />
          )}
        </>
      ) : (
        <>
          <View style={styles.reminderHeader}>
            <Ionicons name="trash" size={20} color="#FF6347" />
            <Text style={[styles.reminderHeaderText, {color: '#FF6347'}]}>Completed Reminders</Text>
            {completedReminders.length > 0 && (
              <TouchableOpacity 
                style={styles.emptyTrashButton}
                onPress={handleEmptyTrash}
              >
                <Text style={styles.emptyTrashText}>Empty</Text>
              </TouchableOpacity>
            )}
          </View>
          
          {completedReminders.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="trash-bin-outline" size={80} color="#ddd" />
              <Text style={styles.emptyText}>Trash is empty</Text>
            </View>
          ) : (
            <FlatList
              data={completedReminders}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <View style={[styles.reminderCard, styles.completedCard]}>
                  <View style={styles.reminderContent}>
                    <Text style={[styles.reminderText, styles.completedText]}>{item.text}</Text>
                    {item.details ? <Text style={styles.reminderDetails}>{item.details}</Text> : null}
                    <Text style={styles.reminderDate}>
                      <Ionicons name="checkmark-circle" size={12} color="#4CAF50" /> 
                      Completed {getFormattedDate(item.completedAt)}
                    </Text>
                  </View>
                  <TouchableOpacity 
                    style={styles.deleteButton}
                    onPress={() => handleDeleteForever(item.id)}
                  >
                    <Ionicons name="close-circle" size={24} color="#FF6347" />
                  </TouchableOpacity>
                </View>
              )}
              contentContainerStyle={styles.listContent}
            />
          )}
        </>
      )}
      
      {/* Add Reminder Modal */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <ScrollView>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>New Reminder</Text>
                <TouchableOpacity onPress={() => setModalVisible(false)}>
                  <Ionicons name="close" size={24} color="#555" />
                </TouchableOpacity>
              </View>
              
              <Text style={styles.inputLabel}>Reminder Title</Text>
              <TextInput
                style={styles.input}
                placeholder="What do you need to remember?"
                value={newReminderText}
                onChangeText={setNewReminderText}
                placeholderTextColor="#999"
              />
              
              <Text style={styles.inputLabel}>Details (Optional)</Text>
              <TextInput
                style={[styles.input, styles.textArea]}
                placeholder="Add details..."
                value={newReminderDetails}
                onChangeText={setNewReminderDetails}
                multiline
                numberOfLines={4}
                placeholderTextColor="#999"
              />
              
              <Text style={styles.inputLabel}>Reminder Date</Text>
              {Platform.OS === 'web' ? (
                <input
                  type="date"
                  value={reminderDate.toISOString().split('T')[0]}
                  onChange={e => setReminderDate(new Date(e.target.value))}
                  style={{ padding: 12, borderRadius: 8, border: '1px solid #eee', marginBottom: 16, width: '100%' }}
                />
              ) : (
                <TouchableOpacity 
                  style={styles.datePickerButton}
                  onPress={() => setShowDatePicker(true)}
                >
                  <Ionicons name="calendar-outline" size={20} color="#007AFF" style={styles.dateIcon} />
                  <Text style={styles.dateText}>{reminderDate.toDateString()}</Text>
                </TouchableOpacity>
              )}
              {showDatePicker && Platform.OS !== 'web' && (
                <DateTimePicker
                  value={reminderDate}
                  mode="date"
                  display="default"
                  onChange={handleDateChange}
                  minimumDate={new Date()}
                />
              )}
              
              <Text style={styles.inputLabel}>Category</Text>
              <View style={styles.categoryContainer}>
                {REMINDER_CATEGORIES.map(category => (
                  <TouchableOpacity
                    key={category.id}
                    style={[
                      styles.categoryButton,
                      selectedCategory === category.id && { backgroundColor: category.color }
                    ]}
                    onPress={() => setSelectedCategory(category.id)}
                  >
                    <Ionicons 
                      name={category.icon} 
                      size={16} 
                      color={selectedCategory === category.id ? '#fff' : category.color} 
                    />
                    <Text 
                      style={[
                        styles.categoryButtonText,
                        selectedCategory === category.id && { color: '#fff' }
                      ]}
                    >
                      {category.label}
                    </Text>
                  </TouchableOpacity>
                ))}
              </View>
              
              <TouchableOpacity 
                style={styles.importantToggle}
                onPress={() => setIsImportant(!isImportant)}
              >
                <View style={[styles.checkbox, isImportant && styles.checkboxChecked]}>
                  {isImportant && <Ionicons name="checkmark" size={16} color="#fff" />}
                </View>
                <Text style={styles.importantText}>Mark as Important</Text>
              </TouchableOpacity>
              
              <TouchableOpacity 
                style={styles.saveButton}
                onPress={handleAddReminder}
                disabled={loading}
              >
                {loading ? (
                  <ActivityIndicator size="small" color="#fff" />
                ) : (
                  <Text style={styles.saveButtonText}>Save Reminder</Text>
                )}
              </TouchableOpacity>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  headerTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  headerButtons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    padding: 8,
    borderRadius: 20,
    marginRight: 8,
  },
  activeButton: {
    backgroundColor: '#555',
  },
  addButton: {
    backgroundColor: '#007AFF',
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.2,
    shadowRadius: 1.5,
  },
  reminderHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 12,
  },
  reminderHeaderText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
    marginLeft: 8,
  },
  listContent: {
    paddingHorizontal: 16,
    paddingBottom: 40,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 50,
  },
  emptyImage: {
    width: 120,
    height: 120,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#888',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#aaa',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  reminderCard: {
    flexDirection: 'row',
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 5,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  importantCard: {
    borderTopRightRadius: 0,
  },
  importantBadge: {
    position: 'absolute',
    top: 0,
    right: 0,
    backgroundColor: '#FF6347',
    paddingHorizontal: 6,
    paddingVertical: 3,
    borderBottomLeftRadius: 8,
  },
  completedCard: {
    backgroundColor: '#f9f9f9',
    borderLeftColor: '#ddd',
    opacity: 0.8,
  },
  reminderContent: {
    flex: 1,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  categoryText: {
    fontSize: 10,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  reminderText: {
    fontSize: 16,
    fontWeight: '600',
    marginTop: 8,
    marginBottom: 4,
    color: '#333',
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#888',
  },
  reminderDetails: {
    fontSize: 14,
    color: '#666',
    marginBottom: 8,
  },
  reminderDate: {
    fontSize: 12,
    color: '#888',
  },
  dateText: {
    fontSize: 12,
    color: '#888',
  },
  completeButton: {
    marginLeft: 10,
    alignSelf: 'center',
  },
  deleteButton: {
    marginLeft: 10,
    alignSelf: 'center',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#fff',
    borderTopLeftRadius: 20,
    borderTopRightRadius: 20,
    padding: 20,
    maxHeight: '90%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.25,
    shadowRadius: 4,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
  },
  inputLabel: {
    fontSize: 14,
    fontWeight: '600',
    color: '#555',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 16,
    fontSize: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#eee',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  datePickerButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    borderRadius: 8,
    padding: 16,
    marginBottom: 16,
    borderWidth: 1,
    borderColor: '#eee',
  },
  dateIcon: {
    marginRight: 10,
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 16,
    gap: 8,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 20,
    borderWidth: 1,
    borderColor: '#eee',
  },
  categoryButtonText: {
    fontSize: 14,
    marginLeft: 6,
  },
  importantToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 8,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#007AFF',
    marginRight: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#007AFF',
  },
  importantText: {
    fontSize: 16,
    color: '#333',
  },
  saveButton: {
    backgroundColor: '#007AFF',
    borderRadius: 10,
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 10,
  },
  saveButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  errorText: {
    color: '#FF6347',
    textAlign: 'center',
    padding: 10,
  },
  emptyTrashButton: {
    marginLeft: 'auto',
    backgroundColor: '#fff',
    borderRadius: 15,
    paddingVertical: 4,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FF6347',
  },
  emptyTrashText: {
    color: '#FF6347',
    fontSize: 12,
    fontWeight: '600',
  },
}); 