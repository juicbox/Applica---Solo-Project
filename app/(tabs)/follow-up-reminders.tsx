import { Ionicons } from '@expo/vector-icons';
import DateTimePicker from '@react-native-community/datetimepicker';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { addDoc, collection, deleteDoc, doc, getDocs, query, Timestamp, updateDoc, where } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Alert, Dimensions, Modal, Platform, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, TouchableWithoutFeedback, View } from 'react-native';
import { db } from '../../firebase';
import { useAuth } from '../AuthContext';

// Reminder categories with their icons and colors
const REMINDER_CATEGORIES = [
  { id: 'interview', label: 'Interview', icon: 'calendar' as const, color: '#4CAF50' },
  { id: 'deadline', label: 'Deadline', icon: 'alarm' as const, color: '#FF6347' },
  { id: 'followup', label: 'Follow Up', icon: 'chatbubbles' as const, color: '#2196F3' },
  { id: 'general', label: 'General', icon: 'bookmark' as const, color: '#9C27B0' },
];

// Screen dimensions for responsive design
const { width: screenWidth } = Dimensions.get('window');

// Add a reusable style for icon shadow
const iconShadow = {
  textShadowColor: 'rgba(0,0,0,0.7)',
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 4,
};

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
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading reminders...</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>My Reminders</Text>
        <Text style={styles.headerSubtitle}>Track and organize your follow-ups</Text>
        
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
      
      {error && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#fff" />
          <Text style={styles.errorText}>{error}</Text>
        </View>
      )}
      
      <ScrollView 
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {!showTrash ? (
          <View style={styles.contentContainer}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="list" size={20} color="#2196F3" />
                <Text style={[styles.sectionHeaderText, {color: '#2196F3'}]}>Active Reminders</Text>
              </View>
              <View style={styles.countBadge}>
                <Text style={styles.countBadgeText}>{reminders.length}</Text>
              </View>
            </View>
            
            {reminders.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="notifications-outline" size={80} color="#fff" style={iconShadow} />
                <Text style={styles.emptyText}>No active reminders</Text>
                <Text style={styles.emptySubtext}>Tap the + button to add your first reminder</Text>
              </View>
            ) : (
              <View style={styles.remindersList}>
                {reminders.map(item => (
                  <View key={item.id} style={styles.cardContainer}>
                    <View style={[
                      styles.reminderCard, 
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
                        <LinearGradient
                          colors={['#4CAF50', '#2E7D32']}
                          style={styles.completeButtonGradient}
                        >
                          <Ionicons name="checkmark" size={16} color="#fff" />
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : (
          <View style={styles.contentContainer}>
            <View style={styles.sectionHeader}>
              <View style={styles.sectionHeaderLeft}>
                <Ionicons name="trash" size={20} color="#FF6347" />
                <Text style={[styles.sectionHeaderText, {color: '#FF6347'}]}>Completed Reminders</Text>
              </View>
              <View style={styles.sectionHeaderRight}>
                {completedReminders.length > 0 && (
                  <TouchableOpacity 
                    style={styles.emptyTrashButton}
                    onPress={handleEmptyTrash}
                  >
                    <Text style={styles.emptyTrashText}>Empty All</Text>
                  </TouchableOpacity>
                )}
              </View>
            </View>
            
            {completedReminders.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="trash-bin-outline" size={80} color="#3a3a3a" />
                <Text style={styles.emptyText}>Trash is empty</Text>
              </View>
            ) : (
              <View style={styles.remindersList}>
                {completedReminders.map(item => (
                  <View key={item.id} style={styles.cardContainer}>
                    <View style={[styles.reminderCard, styles.completedCard]}>
                      <View style={styles.reminderContent}>
                        <View style={styles.reminderHeader}>
                          <View style={[styles.categoryPill, styles.completedCategoryPill]}>
                            <Ionicons 
                              name={(REMINDER_CATEGORIES.find(cat => cat.id === item.category)?.icon || 'bookmark') as any} 
                              size={12} 
                              color="#888" 
                            />
                            <Text style={[styles.categoryText, {color: '#888'}]}>
                              {item.categoryLabel || 'Reminder'}
                            </Text>
                          </View>
                        </View>
                        <Text style={[styles.reminderText, styles.completedText]}>{item.text}</Text>
                        {item.details ? <Text style={[styles.reminderDetails, styles.completedDetails]}>{item.details}</Text> : null}
                        <Text style={styles.reminderDate}>
                          <Ionicons name="checkmark-circle" size={12} color="#4CAF50" /> 
                          Completed {getFormattedDate(item.completedAt)}
                        </Text>
                      </View>
                      <TouchableOpacity 
                        style={styles.deleteButton}
                        onPress={() => handleDeleteForever(item.id)}
                      >
                        <LinearGradient
                          colors={['#FF6347', '#C62828']}
                          style={styles.deleteButtonGradient}
                        >
                          <Ionicons name="trash" size={16} color="#fff" />
                        </LinearGradient>
                      </TouchableOpacity>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        )}
      </ScrollView>
      
      {/* Add Reminder Modal - Bottom Sheet */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableOpacity 
          activeOpacity={1}
          style={styles.modalOverlay}
          onPress={() => setModalVisible(false)}
        >
          <TouchableWithoutFeedback onPress={(e) => e.stopPropagation()}>
            <View style={styles.modalContent}>
              <View style={styles.modalHandle}></View>
              
              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={styles.modalHeader}>
                  <Text style={styles.modalTitle}>New Reminder</Text>
                  <TouchableOpacity 
                    style={styles.closeButton} 
                    onPress={() => setModalVisible(false)}
                  >
                    <Ionicons name="close" size={24} color="#a1a1a6" />
                  </TouchableOpacity>
                </View>
                
                <Text style={styles.inputLabel}>Reminder Title</Text>
                <TextInput
                  style={styles.input}
                  placeholder="What do you need to remember?"
                  value={newReminderText}
                  onChangeText={setNewReminderText}
                  placeholderTextColor="#707070"
                />
                
                <Text style={styles.inputLabel}>Details (Optional)</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  placeholder="Add details..."
                  value={newReminderDetails}
                  onChangeText={setNewReminderDetails}
                  multiline
                  numberOfLines={4}
                  placeholderTextColor="#707070"
                />
                
                <Text style={styles.inputLabel}>Reminder Date</Text>
                {Platform.OS === 'web' ? (
                  <input
                    type="date"
                    value={reminderDate.toISOString().split('T')[0]}
                    onChange={e => setReminderDate(new Date(e.target.value))}
                    style={{ padding: 12, borderRadius: 8, border: '1px solid #eee', marginBottom: 16, width: '100%' }}
                    onClick={e => e.stopPropagation()}
                  />
                ) : (
                  <TouchableOpacity 
                    style={styles.datePickerButton}
                    onPress={() => setShowDatePicker(true)}
                  >
                    <LinearGradient
                      colors={['#f8f9fa', '#f0f0f0']}
                      style={styles.datePickerGradient}
                    >
                      <Ionicons name="calendar-outline" size={20} color="#007AFF" style={styles.dateIcon} />
                      <Text style={styles.datePickerText}>{reminderDate.toDateString()}</Text>
                    </LinearGradient>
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
                        {borderColor: category.color},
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
                          {color: selectedCategory === category.id ? '#fff' : category.color}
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
                  <View style={[styles.checkbox, isImportant && styles.checkedBox]}>
                    {isImportant && <Ionicons name="checkmark" size={16} color="#fff" />}
                  </View>
                  <Text style={styles.importantLabel}>Mark as Important</Text>
                </TouchableOpacity>
                
                <TouchableOpacity 
                  style={styles.submitButton}
                  onPress={handleAddReminder}
                  disabled={loading}
                >
                  <LinearGradient
                    colors={['#2196F3', '#1976D2']}
                    style={styles.submitButtonGradient}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 0 }}
                  >
                    {loading ? (
                      <ActivityIndicator size="small" color="#fff" />
                    ) : (
                      <Text style={styles.submitButtonText}>Save Reminder</Text>
                    )}
                  </LinearGradient>
                </TouchableOpacity>
              </ScrollView>
            </View>
          </TouchableWithoutFeedback>
        </TouchableOpacity>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#121212',
  },
  scrollView: {
    flex: 1,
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
    position: 'relative',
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
    marginBottom: 16,
  },
  headerButtons: {
    position: 'absolute',
    top: 56,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
  },
  iconButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#2a2a2a',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
  },
  activeButton: {
    backgroundColor: '#FF6347',
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: '#007AFF',
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: 8,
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
  contentContainer: {
    margin: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionHeaderText: {
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  sectionHeaderRight: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  countBadge: {
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginLeft: 8,
  },
  countBadgeText: {
    color: '#f5f5f7',
    fontWeight: 'bold',
    fontSize: 12,
  },
  remindersList: {
    marginTop: 8,
  },
  cardContainer: {
    marginBottom: 12,
  },
  reminderCard: {
    backgroundColor: '#1e1e1e',
    flexDirection: 'row',
    borderRadius: 12,
    padding: 16,
    borderLeftWidth: 5,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3,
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
    backgroundColor: '#2a2a2a',
    borderLeftColor: '#3a3a3a',
    opacity: 0.8,
  },
  reminderContent: {
    flex: 1,
  },
  reminderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  categoryPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    alignSelf: 'flex-start',
  },
  completedCategoryPill: {
    backgroundColor: '#3a3a3a',
    opacity: 0.7,
  },
  categoryText: {
    fontSize: 11,
    fontWeight: 'bold',
    marginLeft: 4,
  },
  reminderText: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 6,
    color: '#f5f5f7',
  },
  completedText: {
    textDecorationLine: 'line-through',
    color: '#a1a1a6',
  },
  completedDetails: {
    color: '#a1a1a6',
  },
  reminderDetails: {
    fontSize: 14,
    color: '#d1d1d6',
    marginBottom: 8,
    lineHeight: 20,
  },
  reminderDate: {
    fontSize: 12,
    color: '#a1a1a6',
  },
  dateText: {
    fontSize: 12,
    color: '#a1a1a6',
    fontWeight: '500',
  },
  completeButton: {
    marginLeft: 12,
    alignSelf: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  completeButtonGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  deleteButton: {
    marginLeft: 12,
    alignSelf: 'center',
    width: 36,
    height: 36,
    borderRadius: 18,
    overflow: 'hidden',
  },
  deleteButtonGradient: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  emptyImage: {
    width: 120,
    height: 120,
    marginBottom: 16,
    opacity: 0.7,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#a1a1a6',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#a1a1a6',
    textAlign: 'center',
    paddingHorizontal: 40,
  },
  emptyTrashButton: {
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    paddingVertical: 6,
    paddingHorizontal: 12,
    borderWidth: 1,
    borderColor: '#FF6347',
  },
  emptyTrashText: {
    color: '#FF6347',
    fontSize: 12,
    fontWeight: '600',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    justifyContent: 'flex-end',
  },
  modalContent: {
    backgroundColor: '#1e1e1e',
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    padding: 20,
    paddingTop: 16,
    maxHeight: '90%',
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.2,
    shadowRadius: 8,
  },
  modalHandle: {
    width: 40,
    height: 5,
    backgroundColor: '#3a3a3a',
    borderRadius: 3,
    alignSelf: 'center',
    marginBottom: 16,
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 24,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#f5f5f7',
  },
  closeButton: {
    padding: 4,
    borderRadius: 20,
  },
  inputLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#d1d1d6',
    marginBottom: 8,
  },
  input: {
    backgroundColor: '#2a2a2a',
    borderRadius: 12,
    padding: 16,
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    color: '#f5f5f7',
  },
  textArea: {
    height: 100,
    textAlignVertical: 'top',
  },
  datePickerButton: {
    borderRadius: 12,
    marginBottom: 20,
    overflow: 'hidden',
  },
  datePickerGradient: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 16,
    backgroundColor: '#2a2a2a',
  },
  dateIcon: {
    marginRight: 10,
  },
  datePickerText: {
    fontSize: 16,
    color: '#f5f5f7',
  },
  categoryContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 20,
    gap: 10,
  },
  categoryButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'transparent',
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 20,
    borderWidth: 1,
  },
  categoryButtonText: {
    fontSize: 14,
    marginLeft: 6,
    fontWeight: '500',
  },
  importantToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 24,
    marginTop: 4,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: '#3a3a3a',
    marginRight: 12,
    justifyContent: 'center',
    alignItems: 'center',
  },
  checkedBox: {
    backgroundColor: '#FF6347',
    borderColor: '#FF6347',
  },
  importantLabel: {
    fontSize: 15,
    fontWeight: '600',
    color: '#d1d1d6',
  },
  submitButton: {
    backgroundColor: '#007AFF',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
    marginBottom: 10,
  },
  submitButtonGradient: {
    padding: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cancelButton: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3a3a3a',
    borderRadius: 12,
    paddingVertical: 14,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#a1a1a6',
    fontWeight: '600',
    fontSize: 16,
  },
}); 