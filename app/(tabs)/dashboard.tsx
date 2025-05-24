import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDocs, limit, orderBy, query, Timestamp, updateDoc, where } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Animated, Dimensions, Easing, FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { db } from '../../firebase';
import { useAuth } from '../AuthContext';

// Status colors for visual representation
const STATUS_COLORS = {
  Applied: ['#4CAF50', '#2E7D32'] as const,
  Interview: ['#2196F3', '#1565C0'] as const,
  Offer: ['#9C27B0', '#6A1B9A'] as const,
  Rejected: ['#F44336', '#C62828'] as const,
};

const windowWidth = Dimensions.get('window').width;

const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

// Add a reusable style for icon shadow
const iconShadow = {
  textShadowColor: 'rgba(0,0,0,0.7)',
  textShadowOffset: { width: 0, height: 2 },
  textShadowRadius: 4,
};

export default function DashboardScreen() {
  const { user, loading } = useAuth() as { user: User | null, loading: boolean };
  const router = useRouter();
  type Application = { id: string; trashed?: boolean; [key: string]: any };
  const [applications, setApplications] = useState<Application[]>([]);
  const [fetching, setFetching] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [showTrash, setShowTrash] = useState(false);
  const [trashedApplications, setTrashedApplications] = useState<Application[]>([]);
  const [addModalVisible, setAddModalVisible] = useState(false);
  const [companyName, setCompanyName] = useState('');
  const [jobTitle, setJobTitle] = useState('');
  const [applicationDate, setApplicationDate] = useState('');
  const [jobLink, setJobLink] = useState('');
  const [notes, setNotes] = useState('');
  const [status, setStatus] = useState('Applied');
  const [addLoading, setAddLoading] = useState(false);
  const [modalAnim] = useState(new Animated.Value(0));
  const [showSuccess, setShowSuccess] = useState(false);
  const [successAnim] = useState(new Animated.Value(0));
  const [recentReminders, setRecentReminders] = useState<any[]>([]);
  const [remindersLoading, setRemindersLoading] = useState(true);

  useFocusEffect(
    React.useCallback(() => {
      console.log('Dashboard useFocusEffect triggered');
      const fetchApplications = async () => {
        if (!user) return;
        setFetching(true);
        setFetchError(null);
        try {
          const q = query(collection(db, 'applications'), where('userId', '==', user.uid));
          const querySnapshot = await getDocs(q);
          const allApps = querySnapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Application));
          setApplications(allApps.filter(app => !app.trashed));
          setTrashedApplications(allApps.filter(app => app.trashed));
        } catch (err: any) {
          setFetchError(err.message || 'Failed to fetch applications.');
        } finally {
          setFetching(false);
        }
      };
      const fetchReminders = async () => {
        console.log('fetchReminders called');
        if (!user) return;
        setRemindersLoading(true);
        try {
          const remindersQuery = query(
            collection(db, 'reminders'),
            where('userId', '==', user.uid),
            where('completed', '==', false),
            orderBy('createdAt', 'desc'),
            limit(5)
          );
          const snapshot = await getDocs(remindersQuery);
          const reminders = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
          setRecentReminders(reminders);
          console.log('Fetched recent reminders:', reminders);
        } catch (err) {
          console.error('Error fetching reminders:', err);
          setRecentReminders([]);
        } finally {
          setRemindersLoading(false);
        }
      };
      if (user) {
        fetchApplications();
        fetchReminders();
      }
    }, [user])
  );

  if (loading || fetching) {
    return (
      <View style={styles.centered}>
        <ActivityIndicator size="large" color="#007AFF" />
        <Text style={styles.loadingText}>Loading dashboard...</Text>
      </View>
    );
  }

  if (!user) {
    return null;
  }

  const handleTrashApplication = async (appId: string) => {
    try {
      await updateDoc(doc(db, 'applications', appId), { trashed: true });
      setApplications(applications.filter(app => app.id !== appId));
    } catch (err: any) {
      alert('Failed to move to trash: ' + (err.message || err));
    }
  };

  const handleRestoreApplication = async (appId: string) => {
    try {
      await updateDoc(doc(db, 'applications', appId), { trashed: false });
      setTrashedApplications(trashedApplications.filter(app => app.id !== appId));
      setApplications([...applications, trashedApplications.find(app => app.id === appId)!]);
    } catch (err: any) {
      alert('Failed to restore: ' + (err.message || err));
    }
  };

  const handleDeleteForever = async (appId: string) => {
    try {
      await deleteDoc(doc(db, 'applications', appId));
      setTrashedApplications(trashedApplications.filter(app => app.id !== appId));
    } catch (err: any) {
      alert('Failed to delete: ' + (err.message || err));
    }
  };

  // Status overview counts
  const statusCounts = applications.reduce(
    (acc, app) => {
      acc[app.status] = (acc[app.status] || 0) + 1;
      return acc;
    },
    { Applied: 0, Interview: 0, Offer: 0, Rejected: 0 } as Record<string, number>
  );

  const handleSaveApplication = async () => {
    if (!companyName || !jobTitle || !applicationDate) {
      alert('Please fill in all required fields.');
      return;
    }
    setAddLoading(true);
    try {
      if (!user) throw new Error('User not authenticated');
      const docRef = await addDoc(collection(db, 'applications'), {
        userId: user.uid,
        companyName,
        jobTitle,
        applicationDate: applicationDate || Timestamp.now().toDate().toISOString().slice(0, 10),
        jobLink,
        notes,
        status,
        createdAt: Timestamp.now(),
      });
      setApplications([
        ...applications,
        {
          id: docRef.id,
          companyName,
          jobTitle,
          applicationDate,
          jobLink,
          notes,
          status,
          createdAt: Timestamp.now(),
        },
      ]);
      setShowSuccess(true);
      Animated.timing(successAnim, {
        toValue: 1,
        duration: 500,
        easing: Easing.out(Easing.ease),
        useNativeDriver: true,
      }).start();
      setTimeout(() => {
        Animated.timing(successAnim, {
          toValue: 0,
          duration: 300,
          useNativeDriver: true,
        }).start(() => {
          setShowSuccess(false);
          setAddModalVisible(false);
        });
      }, 1100);
      setCompanyName('');
      setJobTitle('');
      setApplicationDate('');
      setJobLink('');
      setNotes('');
      setStatus('Applied');
    } catch (error: any) {
      alert(error.message || 'Failed to save application.');
    } finally {
      setAddLoading(false);
    }
  };

  const openModal = () => {
    setAddModalVisible(true);
    Animated.timing(modalAnim, {
      toValue: 1,
      duration: 220,
      useNativeDriver: true,
    }).start();
  };

  const closeModal = () => {
    Animated.timing(modalAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(() => setAddModalVisible(false));
  };
  
  console.log('Rendering Recent Reminders:', recentReminders);
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>Applica Dashboard</Text>
        <Text style={styles.headerSubtitle}>Track your job applications</Text>
        <TouchableOpacity
          style={[styles.trashToggle, showTrash ? styles.trashToggleActive : {}]}
          onPress={() => setShowTrash(!showTrash)}
        >
          <Ionicons name="trash-outline" size={22} color={showTrash ? '#fff' : '#FF6347'} style={iconShadow} />
          <Text style={[styles.trashToggleText, showTrash ? styles.trashToggleTextActive : {}]}>
            {showTrash ? 'Active Applications' : 'View Trash'}
          </Text>
        </TouchableOpacity>
      </View>
      
      {fetchError && (
        <View style={styles.errorContainer}>
          <Ionicons name="alert-circle" size={20} color="#fff" />
          <Text style={styles.errorText}>{fetchError}</Text>
        </View>
      )}
      
      <ScrollView
        style={styles.scrollView}
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {showTrash ? (
          // Trash view
          <View style={styles.contentSection}>
            <View style={styles.sectionHeader}>
              <Ionicons name="briefcase" size={24} color="#fff" style={iconShadow} />
              <Text style={[styles.sectionTitle, {color: '#fff'}]}>Trashed Applications</Text>
            </View>
            
            {trashedApplications.length === 0 ? (
              <View style={styles.emptyContainer}>
                <Ionicons name="trash-bin-outline" size={80} color="#ddd" />
                <Text style={styles.emptyText}>Trash is empty</Text>
              </View>
            ) : (
              <View style={styles.trashedGrid}>
                {trashedApplications.map(app => (
                  <View key={app.id} style={styles.trashedCard}> 
                    <View style={styles.cardActions}>
                      <TouchableOpacity 
                        style={styles.actionButton} 
                        onPress={() => handleRestoreApplication(app.id)}
                      >
                        <Ionicons name="arrow-undo-outline" size={26} color="#4CAF50" style={iconShadow} />
                      </TouchableOpacity>
                      <TouchableOpacity 
                        style={styles.actionButton} 
                        onPress={() => handleDeleteForever(app.id)}
                      >
                        <Ionicons name="close-circle" size={26} color="#FF6347" style={iconShadow} />
                      </TouchableOpacity>
                    </View>
                    <View style={styles.cardContent}>
                      <Ionicons name="briefcase" size={36} color="#fff" style={[iconShadow, { marginBottom: 8 }]} />
                      <Text style={styles.appTitle}>{app.companyName}</Text>
                      <Text style={styles.appSubtitle}>{app.jobTitle}</Text>
                      <View style={[styles.statusBadge, {backgroundColor: '#aaa'}]}>
                        <Text style={styles.statusBadgeText}>{app.status}</Text>
                      </View>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </View>
        ) : (
          // Active applications view
          <>
            {/* Status Cards */}
            <View style={styles.metricsRow}>
              {['Applied', 'Interview', 'Offer', 'Rejected'].map(status => (
                <View key={status} style={styles.metricCard}>
                  <LinearGradient
                    colors={STATUS_COLORS[status as keyof typeof STATUS_COLORS]}
                    style={styles.metricGradient}
                  >
                    <View style={styles.metricIconContainer}>
                      <Ionicons 
                        name={
                          status === 'Applied' ? 'document-text' : 
                          status === 'Interview' ? 'people' :
                          status === 'Offer' ? 'checkmark-circle' : 'close-circle'
                        } 
                        size={32} 
                        color="#fff" 
                        style={iconShadow}
                      />
                    </View>
                    <Text style={styles.metricNumber}>{statusCounts[status]}</Text>
                    <Text style={styles.metricLabel}>{status}</Text>
                  </LinearGradient>
                </View>
              ))}
            </View>

            {/* Add Application Button */}
            <TouchableOpacity
              style={styles.addButton}
              onPress={openModal}
              activeOpacity={0.85}
            >
              <Ionicons name="add" size={20} color="#fff" style={{ marginRight: 8 }} />
              <Text style={styles.addButtonText}>Add Application</Text>
            </TouchableOpacity>

            {/* Applications List */}
            <View style={styles.contentSection}>
              <View style={styles.sectionHeader}>
                <Ionicons name="briefcase" size={24} color="#fff" style={iconShadow} />
                <Text style={styles.sectionTitle}>Applications</Text>
              </View>
              
              {applications.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="briefcase-outline" size={80} color="#ddd" />
                  <Text style={styles.emptyText}>No applications yet</Text>
                  <Text style={styles.emptySubtext}>Add your first job application</Text>
                </View>
              ) : (
                <ScrollView 
                  horizontal 
                  showsHorizontalScrollIndicator={false} 
                  contentContainerStyle={styles.cardsScroll}
                >
                  {applications.map(app => (
                    <View key={app.id} style={styles.appCard}>
                      <TouchableOpacity
                        style={styles.cardTrash}
                        onPress={() => handleTrashApplication(app.id)}
                      >
                        <Ionicons name="trash-outline" size={20} color="#FF6347" />
                      </TouchableOpacity>
                      <TouchableOpacity
                        style={styles.cardContent}
                        onPress={() => router.push(`/application-details/${app.id}` as any)}
                        activeOpacity={0.8}
                      >
                        <LinearGradient
                          colors={['rgba(0,122,255,0.2)', 'rgba(10,30,50,0.3)']}
                          style={styles.cardBackground}
                        />
                        <Ionicons name="briefcase" size={36} color="#fff" style={[iconShadow, { marginBottom: 8 }]} />
                        <Text style={styles.appTitle}>{app.companyName}</Text>
                        <Text style={styles.appSubtitle}>{app.jobTitle}</Text>
                        <View style={[styles.statusBadge, { backgroundColor: STATUS_COLORS[app.status as keyof typeof STATUS_COLORS][0] }]}>
                          <Text style={styles.statusBadgeText}>{app.status}</Text>
                        </View>
                      </TouchableOpacity>
                    </View>
                  ))}
                </ScrollView>
              )}
            </View>

            {/* Recent Activity (now Recent Reminders) */}
            <View style={styles.contentSection}>
              <View style={styles.sectionHeader}>
                <Ionicons name="time" size={24} color="#fff" style={iconShadow} />
                <Text style={styles.sectionTitle}>Recent Reminders</Text>
              </View>
              {remindersLoading ? (
                <ActivityIndicator size="small" color="#007AFF" />
              ) : recentReminders.length === 0 ? (
                <Text style={styles.emptyText}>No recent reminders</Text>
              ) : (
                <>
                  <FlatList
                    data={recentReminders}
                    keyExtractor={item => item.id}
                    scrollEnabled={false}
                    renderItem={({ item }) => (
                      <View style={styles.activityRow}>
                        <View style={styles.activityIconContainer}>
                          <Ionicons name="alarm-outline" size={24} color="#fff" style={iconShadow} />
                        </View>
                        <View style={{ flex: 1 }}>
                          <Text style={styles.activityText}>{item.text}</Text>
                          {item.reminderDate && (
                            <Text style={{ color: '#bbb', fontSize: 12 }}>
                              {item.reminderDate.toDate ? item.reminderDate.toDate().toLocaleString() : String(item.reminderDate)}
                            </Text>
                          )}
                        </View>
                      </View>
                    )}
                  />
                </>
              )}
            </View>
          </>
        )}
      </ScrollView>
      
      {/* Add Application Modal */}
      <Modal
        animationType="none"
        transparent={true}
        visible={addModalVisible}
        onRequestClose={closeModal}
      >
        <View style={styles.modalOverlay}>
          <Animated.View style={[styles.modalContent, {
            opacity: modalAnim,
            transform: [{ scale: modalAnim.interpolate({ inputRange: [0, 1], outputRange: [0.95, 1] }) }],
          }]}
          >
            <LinearGradient
              colors={['#1e1e1e', '#121212']}
              style={styles.modalGradient}
            >
              <TouchableOpacity style={styles.modalClose} onPress={closeModal} activeOpacity={0.7}>
                <Ionicons name="close" size={24} color="#a1a1a6" />
              </TouchableOpacity>
              
              <Text style={styles.modalTitle}>Add New Application</Text>
              
              {showSuccess ? (
                <Animated.View style={[styles.successAnimContainer, {
                  opacity: successAnim,
                  transform: [{ scale: successAnim.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1] }) }],
                }]}
                >
                  <View style={styles.successCircle}>
                    <Ionicons name="checkmark" size={48} color="#fff" />
                  </View>
                  <Text style={styles.successText}>Application Added!</Text>
                </Animated.View>
              ) : (
                <>
                  <TextInput
                    style={styles.input}
                    placeholder="Company Name"
                    value={companyName}
                    onChangeText={setCompanyName}
                    placeholderTextColor="#707070"
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Job Title"
                    value={jobTitle}
                    onChangeText={setJobTitle}
                    placeholderTextColor="#707070"
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Application Date (YYYY-MM-DD)"
                    value={applicationDate}
                    onChangeText={setApplicationDate}
                    placeholderTextColor="#707070"
                  />
                  <TextInput
                    style={styles.input}
                    placeholder="Job Link"
                    value={jobLink}
                    onChangeText={setJobLink}
                    placeholderTextColor="#707070"
                  />
                  <TextInput
                    style={[styles.input, { height: 80 }]}
                    placeholder="Notes (max 500 characters)"
                    value={notes}
                    onChangeText={setNotes}
                    multiline
                    maxLength={500}
                    placeholderTextColor="#707070"
                  />
                  
                  <Text style={styles.label}>Status:</Text>
                  <View style={styles.statusContainer}>
                    {STATUS_OPTIONS.map(option => (
                      <TouchableOpacity
                        key={option}
                        style={[
                          styles.statusButton, 
                          status === option && {
                            backgroundColor: STATUS_COLORS[option as keyof typeof STATUS_COLORS][0] 
                          }
                        ]}
                        onPress={() => setStatus(option)}
                        activeOpacity={0.85}
                      >
                        <Text style={status === option ? styles.statusTextSelected : styles.statusText}>
                          {option}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </View>
                  
                  <View style={styles.modalDivider} />
                  
                  {addLoading ? (
                    <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 16 }} />
                  ) : (
                    <TouchableOpacity style={styles.modalButton} onPress={handleSaveApplication} activeOpacity={0.9}>
                      <LinearGradient
                        colors={['#007AFF', '#0066CC']}
                        style={styles.buttonGradient}
                        start={{ x: 0, y: 0 }}
                        end={{ x: 1, y: 0 }}
                      >
                        <Text style={styles.modalButtonText}>SAVE</Text>
                      </LinearGradient>
                    </TouchableOpacity>
                  )}
                </>
              )}
              
              <TouchableOpacity style={styles.modalButtonSecondary} onPress={closeModal} activeOpacity={0.9}>
                <Text style={styles.modalButtonTextSecondary}>CANCEL</Text>
              </TouchableOpacity>
            </LinearGradient>
          </Animated.View>
        </View>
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
    marginBottom: 16,
  },
  trashToggle: {
    position: 'absolute',
    top: 60,
    right: 20,
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 20,
    paddingHorizontal: 14,
    paddingVertical: 8,
  },
  trashToggleActive: {
    backgroundColor: '#FF6347',
  },
  trashToggleText: {
    color: '#FF6347',
    marginLeft: 6,
    fontWeight: '600',
    fontSize: 12,
  },
  trashToggleTextActive: {
    color: '#fff',
  },
  loadingText: {
    marginTop: 12,
    color: '#a1a1a6',
    fontSize: 16,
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
  contentSection: {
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
  metricsRow: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginVertical: 20,
  },
  metricCard: {
    flex: 1,
    borderRadius: 12,
    overflow: 'hidden',
    marginHorizontal: 4,
    height: 100,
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
  metricIconContainer: {
    marginBottom: 8,
  },
  metricNumber: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#fff',
  },
  metricLabel: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    textAlign: 'center',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    marginHorizontal: 16,
    marginBottom: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 3,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cardsScroll: {
    paddingRight: 16,
  },
  trashedGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  appCard: {
    width: windowWidth * 0.7,
    minWidth: 240,
    maxWidth: 320,
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    marginRight: 16,
    marginBottom: 8,
    padding: 20,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    position: 'relative',
    overflow: 'hidden',
  },
  trashedCard: {
    width: '48%',
    backgroundColor: '#2a2a2a',
    borderRadius: 16,
    marginBottom: 16,
    padding: 16,
    elevation: 1,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    position: 'relative',
    opacity: 0.85,
  },
  cardBackground: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    borderRadius: 16,
  },
  cardActions: {
    position: 'absolute',
    top: 8,
    right: 8,
    flexDirection: 'row',
    zIndex: 2,
  },
  actionButton: {
    marginLeft: 8,
    padding: 2,
  },
  cardTrash: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 2,
    padding: 4,
  },
  cardContent: {
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
    paddingVertical: 10,
  },
  appTitle: {
    fontWeight: 'bold',
    fontSize: 18,
    color: '#f5f5f7',
    marginBottom: 2,
    textAlign: 'center',
  },
  appSubtitle: {
    color: '#d1d1d6',
    fontSize: 14,
    marginBottom: 8,
    textAlign: 'center',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 4,
  },
  statusBadgeText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 12,
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#a1a1a6',
    marginTop: 12,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#a1a1a6',
    marginTop: 4,
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    padding: 12,
    marginBottom: 8,
  },
  activityIconContainer: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(0,122,255,0.1)',
    justifyContent: 'center',
    alignItems: 'center',
    marginRight: 12,
  },
  activityText: {
    flex: 1,
    fontSize: 14,
    color: '#d1d1d6',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#121212',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.7)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '90%',
    maxWidth: 400,
    borderRadius: 20,
    overflow: 'hidden',
    elevation: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.3,
    shadowRadius: 20,
  },
  modalGradient: {
    padding: 24,
    paddingTop: 30,
    backgroundColor: '#1e1e1e',
  },
  modalClose: {
    position: 'absolute',
    top: 16,
    right: 16,
    zIndex: 2,
    padding: 4,
  },
  modalTitle: {
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 24,
    textAlign: 'center',
    color: '#f5f5f7',
  },
  input: {
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    padding: 16,
    marginBottom: 16,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#3a3a3a',
    color: '#f5f5f7',
  },
  label: {
    fontSize: 16,
    fontWeight: '500',
    marginBottom: 12,
    color: '#d1d1d6',
  },
  statusContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  statusButton: {
    flex: 1,
    paddingVertical: 10,
    paddingHorizontal: 10,
    borderRadius: 8,
    alignItems: 'center',
    backgroundColor: '#2a2a2a',
    marginHorizontal: 4,
  },
  statusText: {
    color: '#d1d1d6',
    fontWeight: '500',
    fontSize: 13,
  },
  statusTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#3a3a3a',
    marginVertical: 20,
  },
  modalButton: {
    borderRadius: 10,
    overflow: 'hidden',
    marginBottom: 12,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
  },
  buttonGradient: {
    paddingVertical: 16,
    alignItems: 'center',
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  modalButtonSecondary: {
    backgroundColor: 'transparent',
    borderWidth: 1,
    borderColor: '#3a3a3a',
    borderRadius: 10,
    paddingVertical: 15,
    alignItems: 'center',
  },
  modalButtonTextSecondary: {
    color: '#a1a1a6',
    fontWeight: '600',
    fontSize: 16,
  },
  successAnimContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 30,
  },
  successCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4CAF50',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  successText: {
    fontSize: 22,
    fontWeight: 'bold',
    color: '#f5f5f7',
  },
  signOutButton: {
    backgroundColor: '#2a2a2a',
    borderRadius: 10,
    paddingVertical: 12,
    alignItems: 'center',
    marginHorizontal: 16,
    marginTop: 10,
  },
  signOutText: {
    color: '#ff6b6b',
    fontSize: 16,
    fontWeight: '600',
  },
}); 