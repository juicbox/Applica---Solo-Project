import { Feather, Ionicons, MaterialIcons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { getAuth, signOut } from 'firebase/auth';
import { doc, getDoc, updateDoc, arrayUnion } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { ProgressBar } from 'react-native-paper';
import { useAuth } from '../../app/AuthContext';
import { db, storage } from '../../firebase';
import * as DocumentPicker from 'expo-document-picker';
import { ref, uploadBytes, getDownloadURL } from 'firebase/storage';
import * as FileSystem from 'expo-file-system';

type Document = {
  name: string;
  url: string;
  type: string | null;
  size: number | null;
};

type Profile = {
  username: string;
  email: string;
  goalTarget: number;
  goalCompleted: number;
  documents: Document[];
};

export default function ProfileScreen() {
  const router = useRouter();
  const { user } = useAuth();
  
  const [profile, setProfile] = useState<Profile>({
    username: '',
    email: '',
    goalTarget: 20,
    goalCompleted: 16,
    documents: []
  });
  
  const [editMode, setEditMode] = useState({
    profile: false,
    documents: false
  });
  
  const [tempData, setTempData] = useState({
    username: ''
  });

  // Fetch user data
  useEffect(() => {
    const fetchUserData = async () => {
      if (user?.uid) {
        try {
          const userDoc = await getDoc(doc(db, "users", user.uid));
          if (userDoc.exists()) {
            const data = userDoc.data();
            setProfile({
              username: data.username || '',
              email: data.email || user?.email || '',
              goalTarget: data.goalTarget || 20,
              goalCompleted: data.goalCompleted || 16,
              documents: data.documents || []
            });
          }
        } catch (error) {
          Alert.alert("Error", "Failed to fetch user data");
        }
      }
    };
    fetchUserData();
  }, [user?.uid]);

  const handleSignOut = async () => {
    try {
      await signOut(getAuth());
      router.replace('/login');
    } catch (error) {
      Alert.alert("Error", "Failed to sign out");
    }
  };

  const handleProfileUpdate = async () => {
    try {
      await updateDoc(doc(db, "users", user.uid), {
        username: tempData.username
      });
      setProfile(prev => ({
        ...prev,
        username: tempData.username
      }));
      setEditMode({...editMode, profile: false});
    } catch (error) {
      Alert.alert("Error", "Failed to update profile");
    }
  };

const handleDocumentUpload = async () => {
  try {
    console.log('[1/8] Starting document picker...');
    
    // 1. Pick document
    const result = await DocumentPicker.getDocumentAsync({
      type: '*/*',
      copyToCacheDirectory: true,
    });

    console.log('[2/8] Document picked:', result);

    if (result.type !== 'success') {
      console.log('Document picking cancelled');
      return;
    }

    Alert.alert('Uploading', 'Preparing your document...');
    
    // 2. Create storage reference
    const userId = user?.uid;
    if (!userId) throw new Error('User not authenticated');
    
    const timestamp = Date.now();
    const filename = `${timestamp}_${result.name.replace(/[^a-zA-Z0-9.]/g, '_')}`;
    const storagePath = `user-documents/${userId}/${filename}`;
    const storageRef = ref(storage, storagePath);
    
    console.log('[3/8] Storage reference:', storagePath);

    // 3. Read file content
    console.log('[4/8] Reading file content...');
    const fileUri = result.uri;
    const fileContent = await FileSystem.readAsStringAsync(fileUri, {
      encoding: FileSystem.EncodingType.Base64,
    });

    // 4. Create blob
    console.log('[5/8] Creating blob...');
    const response = await fetch(fileUri);
    const blob = await response.blob();
    console.log('Blob created via fetch:', blob);
    
    // 5. Upload to storage
    console.log('[6/8] Uploading to Firebase Storage...');
    Alert.alert('Uploading', 'Uploading to cloud storage...');
    
    await uploadBytes(storageRef, blob);
    console.log('Upload complete!');

    // 6. Get download URL
    console.log('[7/8] Getting download URL...');
    const downloadURL = await getDownloadURL(storageRef);

    // 7. Update Firestore
    console.log('[8/8] Updating Firestore...');
    await updateDoc(doc(db, "users", userId), {
      documents: arrayUnion({
        name: result.name,
        url: downloadURL,
        type: result.mimeType,
        size: result.size,
        uploadedAt: new Date().toISOString()
      })
    });

    // 8. Update local state
    setProfile(prev => ({
      ...prev,
      documents: [
        ...prev.documents,
        {
          name: result.name,
          url: downloadURL,
          type: result.mimeType,
          size: result.size
        }
      ]
    }));

    Alert.alert('Success', 'Document uploaded successfully!');
    console.log('Document upload complete!');

  } catch (error) {
    console.error('Upload failed:', error);
    Alert.alert('Error', `Upload failed: ${error.message}`);
  }
};
  const handleDeleteDocument = async (index: number) => {
    try {
      const updatedDocuments = [...profile.documents];
      updatedDocuments.splice(index, 1);
      
      await updateDoc(doc(db, "users", user.uid), {
        documents: updatedDocuments
      });
      
      setProfile(prev => ({
        ...prev,
        documents: updatedDocuments
      }));
      
    } catch (error) {
      Alert.alert("Error", "Failed to delete document");
    }
  };

  // Hardcoded values
  const progress = 0.6;
  const progressText = "60%";
  const goalText = "16/20 job applied";

  return (
    <ScrollView 
      style={styles.scrollContainer}
      contentContainerStyle={styles.scrollContent}
      showsVerticalScrollIndicator={true}
    >
      {/* Avatar */}
      <View style={styles.avatarContainer}>
        <Ionicons name="person-circle" size={100} color="#007AFF" />
      </View>

      {/* Profile Card */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Profile</Text>
          <TouchableOpacity 
            onPress={() => {
              setTempData({...tempData, username: profile.username});
              setEditMode({...editMode, profile: true});
            }}
          >
            <Text style={styles.changeText}>Edit</Text>
          </TouchableOpacity>
        </View>
        
        {editMode.profile ? (
          <TextInput
            style={styles.input}
            value={tempData.username}
            onChangeText={(text) => setTempData({...tempData, username: text})}
            placeholder="Enter username"
            placeholderTextColor="#a1a1a6"
          />
        ) : (
          <View style={styles.infoItem}>
            <Text style={styles.infoLabel}>Username</Text>
            <Text style={styles.infoValue}>{profile.username || 'Not set'}</Text>
          </View>
        )}
        
        <View style={styles.infoItem}>
          <Text style={styles.infoLabel}>Email</Text>
          <Text style={styles.infoValue}>{profile.email}</Text>
        </View>
        
        {editMode.profile && (
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={styles.cancelButton}
              onPress={() => setEditMode({...editMode, profile: false})}
            >
              <Text style={styles.buttonText}>Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity 
              style={styles.saveButton}
              onPress={handleProfileUpdate}
            >
              <Text style={styles.buttonText}>Save</Text>
            </TouchableOpacity>
          </View>
        )}
      </View>
        
      {/* Goals Card */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Set Goal</Text>
          <TouchableOpacity>
            <Text style={styles.changeText}>Change</Text>
          </TouchableOpacity>
        </View>
        <View style={styles.progressHeader}>
          <Text style={styles.progressText}>{progressText}</Text>
        </View>
        <ProgressBar 
          progress={progress} 
          color="#4CAF50" 
          style={styles.progressBar} 
        />
        <Text style={styles.goalText}>{goalText}</Text>
      </View>

      {/* Documents Card */}
      <View style={styles.card}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Saved Documents</Text>
          <TouchableOpacity onPress={() => setEditMode({...editMode, documents: !editMode.documents})}>
            <Text style={styles.changeText}>{editMode.documents ? 'Done' : 'Edit'}</Text>
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity 
          style={styles.uploadButton}
          onPress={handleDocumentUpload}
        >
          <Feather name="upload" size={20} color="#007AFF" />
          <Text style={styles.uploadText}>Upload document</Text>
        </TouchableOpacity>
        
        {profile.documents.length > 0 ? (
          profile.documents.map((doc, index) => (
            <View key={index} style={styles.documentItem}>
              <MaterialIcons name="insert-drive-file" size={24} color="#007AFF" />
              <Text style={styles.documentName}>{doc.name}</Text>
              {editMode.documents && (
                <TouchableOpacity 
                  style={styles.deleteButton}
                  onPress={() => handleDeleteDocument(index)}
                >
                  <Feather name="trash-2" size={18} color="#ff4444" />
                </TouchableOpacity>
              )}
            </View>
          ))
        ) : (
          <View style={styles.documentPlaceholder}>
            <MaterialIcons name="insert-drive-file" size={40} color="#a1a1a6" />
            <Text style={styles.placeholderText}>No documents yet</Text>
          </View>
        )}
      </View>
      
      {/* Sign Out Button */}
      <View style={styles.cardS}>
        <TouchableOpacity 
          style={styles.signOutButton} 
          onPress={handleSignOut}
        >
          <Text style={styles.signOutText}>Sign Out</Text>
        </TouchableOpacity>
      </View>
      
      {/* Extra space at the bottom */}
      <View style={{ height: 20 }} />
    </ScrollView>
  );
}

// Styles remain the same as in your original code
const styles = StyleSheet.create({
  scrollContainer: {
    flex: 1,
    backgroundColor: '#121212',
  },
  scrollContent: {
    padding: 16,
    paddingTop: 40,
    alignItems: 'center',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
    width: '100%',
  },
  headerText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#f5f5f7',
  },
  editButton: {
    backgroundColor: '#1e1e1e',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
  },
  editButtonText: {
    color: '#007AFF',
    fontWeight: '500',
  },
  avatarContainer: {
    alignItems: 'center',
    marginBottom: 24,
  },
  card: {
    backgroundColor: '#1e1e1e',
    borderRadius: 16,
    padding: 24,
    width: '100%',
    marginBottom: 16,
  },
  cardS: {
    backgroundColor: '#2A2A2A',
    borderRadius: 16,
    padding: 4,
    width: '100%',
    marginBottom: 16,
  },
  label: {
    color: '#a1a1a6',
    fontSize: 14,
    marginBottom: 8,
  },
  value: {
    color: '#f5f5f7',
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  username: {
    color: '#f5f5f7',
    fontSize: 22,
    fontWeight: 'bold',
    marginBottom: 16,
  },
  input: {
    backgroundColor: '#252525',
    color: '#f5f5f7',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
    fontSize: 16,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  sectionTitle: {
    color: '#f5f5f7',
    fontSize: 18,
    fontWeight: 'bold',
  },
  changeText: {
    color: '#007AFF',
    fontSize: 14,
    fontWeight: '500',
  },
  progressHeader: {
    alignItems: 'flex-end',
    marginBottom: 8,
  },
  progressBar: {
    height: 10,
    borderRadius: 5,
    marginVertical: 8,
    backgroundColor: '#333',
  },
  progressText: {
    color: '#4CAF50',
    fontSize: 16,
    fontWeight: 'bold',
    alignSelf: 'flex-end',
  },
  goalText: {
    color: '#a1a1a6',
    fontSize: 14,
    marginTop: 4,
  },
  uploadButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#252525',
    padding: 12,
    borderRadius: 8,
    marginBottom: 16,
  },
  uploadText: {
    color: '#007AFF',
    fontSize: 16,
    marginLeft: 8,
  },
  documentPlaceholder: {
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
    borderWidth: 1,
    borderColor: '#333',
    borderRadius: 8,
    borderStyle: 'dashed',
  },
  placeholderText: {
    color: '#a1a1a6',
    fontSize: 14,
    marginTop: 8,
  },
  documentItem: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 12,
    backgroundColor: '#252525',
    borderRadius: 8,
    marginBottom: 8,
  },
  documentName: {
    color: '#f5f5f7',
    fontSize: 16,
    marginLeft: 12,
    flex: 1,
  },
  deleteButton: {
    padding: 4,
  },
  buttonRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: 12,
  },
  saveButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
  },
  cancelButton: {
    backgroundColor: '#333',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 4,
  },
  buttonText: {
    color: '#f5f5f7',
    fontWeight: '500',
  },
  infoItem: {
    marginBottom: 16,
    width: '100%',
  },
  infoLabel: {
    color: '#a1a1a6',
    fontSize: 14,
    marginBottom: 4,
  },
  infoValue: {
    color: '#f5f5f7',
    fontSize: 16,
    fontWeight: 'bold',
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