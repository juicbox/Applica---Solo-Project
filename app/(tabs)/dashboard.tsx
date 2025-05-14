import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { signOut, User } from 'firebase/auth';
import { addDoc, collection, deleteDoc, doc, getDocs, query, Timestamp, updateDoc, where } from 'firebase/firestore';
import React, { useState } from 'react';
import { ActivityIndicator, Animated, Button, Dimensions, Easing, FlatList, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { auth, db } from '../../firebase';
import { useAuth } from '../AuthContext';

const RECENT_ACTIVITY: { id: string; icon: typeof Ionicons.defaultProps['name']; text: string; page: 'follow-up-reminders' | 'application-details' }[] = [
  { id: '1', icon: 'alarm', text: 'Follow up with Google tomorrow', page: 'follow-up-reminders' },
  { id: '2', icon: 'call', text: 'Scheduled interview with Amazon', page: 'follow-up-reminders' },
  { id: '3', icon: 'mail', text: 'Received offer from Microsoft', page: 'application-details' },
];

const windowWidth = Dimensions.get('window').width;

const STATUS_OPTIONS = ['Applied', 'Interview', 'Offer', 'Rejected'];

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

  useFocusEffect(
    React.useCallback(() => {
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
      if (user) fetchApplications();
    }, [user])
  );

  if (loading || fetching) {
    return (
      <View style={styles.centered}><ActivityIndicator size="large" color="#007AFF" /></View>
    );
  }

  if (!user) {
    return null; // Will redirect
  }

  const handleSignOut = async () => {
    await signOut(auth);
    router.replace('/login');
  };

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

  return (
    <ScrollView style={styles.container} contentContainerStyle={{ paddingBottom: 32, backgroundColor: '#f8f9fa' }}>
      <View style={styles.dashboardHeader}>
        <Text style={styles.header}>Applica Dashboard</Text>
        <TouchableOpacity
          style={[styles.trashToggle, showTrash ? styles.trashToggleActive : {}]}
          onPress={() => setShowTrash(!showTrash)}
        >
          <Ionicons name="trash-outline" size={18} color={showTrash ? '#fff' : '#FF6347'} />
          <Text style={[styles.trashToggleText, showTrash ? styles.trashToggleTextActive : {}]}>{showTrash ? 'Show Active' : 'Show Trash'}</Text>
        </TouchableOpacity>
      </View>
      {showTrash ? (
        <>
          <Text style={styles.sectionTitle}>Trashed Applications</Text>
          {trashedApplications.length === 0 ? (
            <View style={styles.emptyContainer}>
              <Ionicons name="trash-bin-outline" size={80} color="#ddd" />
              <Text style={styles.emptyText}>Trash is empty</Text>
            </View>
          ) : (
            trashedApplications.map(app => (
              <View key={app.id} style={[styles.appCard, styles.trashedCard]}> 
                <View style={styles.cardActions}>
                  <TouchableOpacity onPress={() => handleRestoreApplication(app.id)}>
                    <Ionicons name="arrow-undo-outline" size={22} color="#4CAF50" />
                  </TouchableOpacity>
                  <TouchableOpacity onPress={() => handleDeleteForever(app.id)}>
                    <Ionicons name="close-circle" size={22} color="#FF6347" />
                  </TouchableOpacity>
                </View>
                <View style={styles.cardContent}>
                  <Ionicons name="briefcase" size={32} color="#aaa" style={{ marginBottom: 8 }} />
                  <Text style={styles.appTitle}>{app.companyName}</Text>
                  <Text style={styles.appSubtitle}>{app.jobTitle}</Text>
                  <Text style={styles.appStatus}>{app.status}</Text>
                </View>
              </View>
            ))
          )}
        </>
      ) : (
        <>
          <View style={styles.statusOverviewRow}>
            {['Applied', 'Interview', 'Offer', 'Rejected'].map(label => (
              <View key={label} style={styles.statusOverviewBox}>
                <Text style={styles.statusOverviewCount}>{statusCounts[label]}</Text>
                <Text style={styles.statusOverviewLabel}>{label}</Text>
              </View>
            ))}
          </View>
          <TouchableOpacity
            style={styles.addButton}
            onPress={openModal}
            activeOpacity={0.85}
          >
            <Ionicons name="add" size={20} color="#fff" style={{ marginRight: 8 }} />
            <Text style={styles.addButtonText}>Add Application</Text>
          </TouchableOpacity>
          <View style={styles.cardsScrollContainer}>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.cardsScroll}>
              {applications.length === 0 ? (
                <View style={styles.emptyContainer}>
                  <Ionicons name="briefcase-outline" size={80} color="#ddd" />
                  <Text style={styles.emptyText}>No applications yet.</Text>
                </View>
              ) : (
                applications.map(app => (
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
                      <Ionicons name="briefcase" size={32} color="#007AFF" style={{ marginBottom: 8 }} />
                      <Text style={styles.appTitle}>{app.companyName}</Text>
                      <Text style={styles.appSubtitle}>{app.jobTitle}</Text>
                      <Text style={styles.appStatus}>{app.status}</Text>
                    </TouchableOpacity>
                  </View>
                ))
              )}
            </ScrollView>
          </View>
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recent Activity</Text>
            <FlatList
              data={RECENT_ACTIVITY}
              keyExtractor={item => item.id}
              renderItem={({ item }) => (
                <TouchableOpacity
                  style={styles.activityRow}
                  onPress={() => router.push(`/${item.page}` as const)}
                  activeOpacity={0.7}
                >
                  <Ionicons name={item.icon} size={20} color="#007AFF" style={{ marginRight: 12 }} />
                  <Text>{item.text}</Text>
                </TouchableOpacity>
              )}
            />
          </View>
        </>
      )}
      {fetchError && <Text style={{ color: 'red', marginBottom: 12 }}>{fetchError}</Text>}
      <Button title="Sign Out" onPress={handleSignOut} color="#d9534f" />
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
            <TouchableOpacity style={styles.modalClose} onPress={closeModal} activeOpacity={0.7}>
              <Ionicons name="close" size={24} color="#bbb" />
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
                  placeholderTextColor="#bbb"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Job Title"
                  value={jobTitle}
                  onChangeText={setJobTitle}
                  placeholderTextColor="#bbb"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Application Date (YYYY-MM-DD)"
                  value={applicationDate}
                  onChangeText={setApplicationDate}
                  placeholderTextColor="#bbb"
                />
                <TextInput
                  style={styles.input}
                  placeholder="Job Link"
                  value={jobLink}
                  onChangeText={setJobLink}
                  placeholderTextColor="#bbb"
                />
                <TextInput
                  style={[styles.input, { height: 80 }]}
                  placeholder="Notes (max 500 characters)"
                  value={notes}
                  onChangeText={setNotes}
                  multiline
                  maxLength={500}
                  placeholderTextColor="#bbb"
                />
                <Text style={styles.label}>Status:</Text>
                <View style={styles.statusRowPolished}>
                  {STATUS_OPTIONS.map(option => (
                    <TouchableOpacity
                      key={option}
                      style={[styles.statusButtonPolished, status === option && styles.statusButtonPolishedSelected]}
                      onPress={() => setStatus(option)}
                      activeOpacity={0.85}
                    >
                      <Text style={status === option ? styles.statusTextSelected : styles.statusText}>{option}</Text>
                    </TouchableOpacity>
                  ))}
                </View>
                <View style={styles.modalDivider} />
                {addLoading ? (
                  <ActivityIndicator size="large" color="#007AFF" style={{ marginTop: 16 }} />
                ) : (
                  <TouchableOpacity style={styles.modalButton} onPress={handleSaveApplication} activeOpacity={0.9}>
                    <Text style={styles.modalButtonText}>SAVE</Text>
                  </TouchableOpacity>
                )}
              </>
            )}
            <TouchableOpacity style={[styles.modalButton, styles.modalButtonSecondary]} onPress={closeModal} activeOpacity={0.9}>
              <Text style={[styles.modalButtonText, styles.modalButtonTextSecondary]}>CANCEL</Text>
            </TouchableOpacity>
          </Animated.View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  dashboardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 16,
    paddingHorizontal: 20,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    marginBottom: 8,
  },
  header: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  trashToggle: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f0f0f0',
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
    fontWeight: 'bold',
  },
  trashToggleTextActive: {
    color: '#fff',
  },
  statusOverviewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
    gap: 8,
    paddingHorizontal: 16,
  },
  statusOverviewBox: {
    flex: 1,
    backgroundColor: '#fff',
    borderRadius: 10,
    alignItems: 'center',
    paddingVertical: 16,
    marginHorizontal: 4,
    elevation: 1,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 2,
  },
  statusOverviewCount: {
    fontWeight: 'bold',
    fontSize: 18,
    color: '#007AFF',
  },
  statusOverviewLabel: {
    color: '#333',
    fontSize: 13,
    marginTop: 2,
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#007AFF',
    borderRadius: 24,
    paddingVertical: 12,
    paddingHorizontal: 24,
    alignSelf: 'center',
    marginBottom: 24,
    marginTop: 8,
    elevation: 2,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 2,
  },
  addButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
  cardsScrollContainer: {
    marginBottom: 24,
  },
  cardsScroll: {
    paddingLeft: 16,
    paddingRight: 8,
    alignItems: 'center',
  },
  appCard: {
    width: windowWidth * 0.7,
    minWidth: 260,
    maxWidth: 340,
    backgroundColor: '#fff',
    borderRadius: 16,
    marginRight: 16,
    padding: 20,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 3,
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 4,
    position: 'relative',
  },
  trashedCard: {
    opacity: 0.7,
  },
  cardActions: {
    position: 'absolute',
    top: 10,
    right: 10,
    flexDirection: 'row',
    gap: 12,
    zIndex: 2,
  },
  cardTrash: {
    position: 'absolute',
    top: 10,
    right: 10,
    zIndex: 2,
  },
  cardContent: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    width: '100%',
  },
  appTitle: {
    fontWeight: 'bold',
    fontSize: 18,
    color: '#333',
    marginBottom: 2,
    textAlign: 'center',
  },
  appSubtitle: {
    color: '#555',
    fontSize: 15,
    marginBottom: 2,
    textAlign: 'center',
  },
  appStatus: {
    color: '#007AFF',
    fontWeight: 'bold',
    fontSize: 14,
    marginTop: 2,
    textAlign: 'center',
  },
  emptyContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
    width: '100%',
  },
  emptyText: {
    fontSize: 18,
    fontWeight: '600',
    color: '#888',
    marginTop: 12,
    marginBottom: 8,
    textAlign: 'center',
  },
  section: {
    marginBottom: 24,
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 16,
    marginHorizontal: 16,
    shadowColor: '#000',
    shadowOpacity: 0.04,
    shadowRadius: 2,
    elevation: 1,
  },
  sectionTitle: {
    fontWeight: 'bold',
    fontSize: 16,
    marginBottom: 12,
    color: '#333',
  },
  activityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#f8f9fa',
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.18)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 100,
  },
  modalContent: {
    backgroundColor: 'linear-gradient(135deg, #fafdff 0%, #f3f6fa 100%)',
    borderRadius: 22,
    paddingVertical: 38,
    paddingHorizontal: 32,
    width: '100%',
    maxWidth: 400,
    minWidth: 0,
    borderWidth: 1,
    borderColor: '#e3e6ea',
    elevation: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.13,
    shadowRadius: 24,
    alignItems: 'stretch',
    position: 'relative',
  },
  modalClose: {
    position: 'absolute',
    top: 18,
    right: 18,
    zIndex: 2,
    padding: 4,
  },
  modalDivider: {
    height: 1,
    backgroundColor: '#e3e6ea',
    marginVertical: 18,
    borderRadius: 1,
  },
  modalTitle: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 32,
    textAlign: 'center',
    color: '#1a1a1a',
    letterSpacing: 0.5,
  },
  input: {
    backgroundColor: '#f7f8fa',
    borderRadius: 14,
    padding: 16,
    fontSize: 16,
    marginBottom: 20,
    borderWidth: 1,
    borderColor: '#e3e6ea',
  },
  label: {
    alignSelf: 'flex-start',
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#444',
    fontSize: 15,
  },
  statusRowPolished: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    marginBottom: 24,
    gap: 8,
    justifyContent: 'center',
    paddingHorizontal: 0,
  },
  statusButtonPolished: {
    paddingVertical: 8,
    paddingHorizontal: 18,
    borderRadius: 18,
    borderWidth: 1.5,
    borderColor: '#e3e6ea',
    backgroundColor: '#f7f8fa',
    marginHorizontal: 2,
    minWidth: 70,
    alignItems: 'center',
    marginBottom: 8,
    elevation: 1,
    shadowColor: '#007AFF',
    shadowOpacity: 0.04,
    shadowRadius: 1,
  },
  statusButtonPolishedSelected: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOpacity: 0.12,
    shadowRadius: 2,
  },
  statusText: {
    color: '#333',
    fontWeight: '500',
    fontSize: 15,
  },
  statusTextSelected: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 15,
  },
  modalButton: {
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: 'center',
    marginBottom: 14,
    backgroundColor: '#007AFF',
    shadowColor: '#007AFF',
    shadowOpacity: 0.10,
    shadowRadius: 2,
    elevation: 1,
  },
  modalButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 17,
    letterSpacing: 1,
  },
  modalButtonSecondary: {
    backgroundColor: '#f3f3f3',
    borderWidth: 1,
    borderColor: '#e3e6ea',
  },
  modalButtonTextSecondary: {
    color: '#888',
  },
  successAnimContainer: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 40,
  },
  successCircle: {
    width: 80,
    height: 80,
    borderRadius: 40,
    backgroundColor: '#4BB543',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
    shadowColor: '#4BB543',
    shadowOpacity: 0.18,
    shadowRadius: 8,
    elevation: 4,
  },
  successText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 8,
    textAlign: 'center',
  },
}); 