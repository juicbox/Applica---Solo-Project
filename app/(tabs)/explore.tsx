// import { Ionicons } from '@expo/vector-icons';
// import { useRouter } from 'expo-router';
// import { addDoc, collection, Timestamp } from 'firebase/firestore';
// import { useState } from 'react';
// import { ActivityIndicator, Alert, FlatList, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
// import { db } from '../../firebase';
// import { useAuth } from '../AuthContext';

// // Mock job data - in a real app, this would come from an API
// const MOCK_JOBS = [
//   {
//     id: '1',
//     company: 'Google',
//     title: 'Software Engineer',
//     location: 'Mountain View, CA',
//     description: 'Join our team to build next-generation web applications.',
//     posted: '3 days ago',
//   },
//   {
//     id: '2',
//     company: 'Microsoft',
//     title: 'Full Stack Developer',
//     location: 'Redmond, WA',
//     description: 'Looking for talented developers to work on cloud infrastructure.',
//     posted: '1 week ago',
//   },
//   {
//     id: '3',
//     company: 'Amazon',
//     title: 'Mobile Developer',
//     location: 'Seattle, WA',
//     description: 'Help us build innovative mobile experiences for millions of customers.',
//     posted: '2 days ago',
//   },
//   {
//     id: '4',
//     company: 'Apple',
//     title: 'iOS Engineer',
//     location: 'Cupertino, CA',
//     description: 'Join the team building the next generation of iOS applications.',
//     posted: '5 days ago',
//   },
//   {
//     id: '5',
//     company: 'Meta',
//     title: 'React Native Developer',
//     location: 'Menlo Park, CA',
//     description: 'Work on cutting-edge mobile applications using React Native framework.',
//     posted: '1 day ago',
//   },
// ];

// export default function ExploreScreen() {
//   const { user } = useAuth() as { user: any, loading: boolean };
//   const router = useRouter();
//   const [searchQuery, setSearchQuery] = useState('');
//   const [loading, setLoading] = useState(false);
  
//   // Filter jobs based on search query
//   const filteredJobs = MOCK_JOBS.filter(job => {
//     const query = searchQuery.toLowerCase();
//     return (
//       job.company.toLowerCase().includes(query) ||
//       job.title.toLowerCase().includes(query) ||
//       job.location.toLowerCase().includes(query) ||
//       job.description.toLowerCase().includes(query)
//     );
//   });
  
//   const handleAddToApplications = async (job: typeof MOCK_JOBS[0]) => {
//     if (!user) {
//       Alert.alert('Error', 'You must be logged in to save job applications');
//       return;
//     }
    
//     setLoading(true);
//     try {
//       // Add to Firestore applications collection
//       await addDoc(collection(db, 'applications'), {
//         userId: user.uid,
//         companyName: job.company,
//         jobTitle: job.title,
//         applicationDate: new Date().toISOString().slice(0, 10),
//         jobLink: `https://example.com/jobs/${job.id}`, // Mock URL
//         notes: `From job board: ${job.description}`,
//         status: 'Applied',
//         createdAt: Timestamp.now(),
//       });
      
//       Alert.alert(
//         'Success', 
//         'Job saved to your applications!',
//         [
//           { 
//             text: 'View Applications', 
//             onPress: () => router.push('/dashboard')
//           },
//           { 
//             text: 'Continue Browsing', 
//             style: 'cancel'
//           },
//         ]
//       );
//     } catch (error: any) {
//       Alert.alert('Error', error.message || 'Failed to save job application');
//     } finally {
//       setLoading(false);
//     }
//   };
  
//   const renderJobItem = ({ item }: { item: typeof MOCK_JOBS[0] }) => (
//     <View style={styles.jobCard}>
//       <Text style={styles.companyName}>{item.company}</Text>
//       <Text style={styles.jobTitle}>{item.title}</Text>
//       <Text style={styles.jobLocation}>
//         <Ionicons name="location" size={14} color="#555" /> {item.location}
//       </Text>
//       <Text style={styles.jobDescription}>{item.description}</Text>
//       <View style={styles.jobFooter}>
//         <Text style={styles.postedTime}>{item.posted}</Text>
//         <TouchableOpacity 
//           style={styles.applyButton}
//           onPress={() => handleAddToApplications(item)}
//           disabled={loading}
//         >
//           {loading ? (
//             <ActivityIndicator size="small" color="#fff" />
//           ) : (
//             <Text style={styles.applyButtonText}>Add to Applications</Text>
//           )}
//         </TouchableOpacity>
//       </View>
//     </View>
//   );
  
//   return (
//     <View style={styles.container}>
//       <Text style={styles.header}>Explore Jobs</Text>
      
//       <View style={styles.searchContainer}>
//         <Ionicons name="search" size={20} color="#555" style={styles.searchIcon} />
//         <TextInput
//           style={styles.searchInput}
//           placeholder="Search jobs, companies, or locations..."
//           value={searchQuery}
//           onChangeText={setSearchQuery}
//         />
//         {searchQuery.length > 0 && (
//           <TouchableOpacity onPress={() => setSearchQuery('')}>
//             <Ionicons name="close-circle" size={20} color="#555" />
//           </TouchableOpacity>
//         )}
//       </View>
      
//       <FlatList
//         data={filteredJobs}
//         keyExtractor={item => item.id}
//         renderItem={renderJobItem}
//         contentContainerStyle={styles.listContent}
//         ListEmptyComponent={
//           <Text style={styles.emptyText}>No jobs found. Try a different search.</Text>
//         }
//       />
      
//       <View style={styles.footer}>
//         <Text style={styles.footerText}>
//           Note: This is a demo with mock job data. In a real app, jobs would be fetched from an API.
//         </Text>
//       </View>
//     </View>
//   );
// }

// const styles = StyleSheet.create({
//   container: {
//     flex: 1,
//     backgroundColor: '#fff',
//     padding: 20,
//   },
//   header: {
//     fontSize: 24,
//     fontWeight: 'bold',
//     marginBottom: 20,
//     alignSelf: 'center',
//   },
//   searchContainer: {
//     flexDirection: 'row',
//     alignItems: 'center',
//     backgroundColor: '#f0f0f0',
//     borderRadius: 25,
//     paddingHorizontal: 15,
//     marginBottom: 20,
//   },
//   searchIcon: {
//     marginRight: 10,
//   },
//   searchInput: {
//     flex: 1,
//     height: 46,
//     fontSize: 16,
//   },
//   listContent: {
//     paddingBottom: 20,
//   },
//   jobCard: {
//     backgroundColor: '#f9f9f9',
//     borderRadius: 12,
//     padding: 16,
//     marginBottom: 16,
//     borderWidth: 1,
//     borderColor: '#eee',
//   },
//   companyName: {
//     fontWeight: 'bold',
//     fontSize: 16,
//     color: '#333',
//   },
//   jobTitle: {
//     fontSize: 18,
//     fontWeight: 'bold',
//     marginTop: 4,
//     marginBottom: 8,
//     color: '#007AFF',
//   },
//   jobLocation: {
//     fontSize: 14,
//     color: '#555',
//     marginBottom: 8,
//   },
//   jobDescription: {
//     fontSize: 14,
//     color: '#444',
//     marginBottom: 12,
//   },
//   jobFooter: {
//     flexDirection: 'row',
//     justifyContent: 'space-between',
//     alignItems: 'center',
//     marginTop: 8,
//   },
//   postedTime: {
//     fontSize: 12,
//     color: '#888',
//   },
//   applyButton: {
//     backgroundColor: '#007AFF',
//     paddingVertical: 8,
//     paddingHorizontal: 14,
//     borderRadius: 20,
//   },
//   applyButtonText: {
//     color: '#fff',
//     fontWeight: 'bold',
//     fontSize: 14,
//   },
//   emptyText: {
//     textAlign: 'center',
//     marginTop: 40,
//     fontSize: 16,
//     color: '#888',
//   },
//   footer: {
//     marginTop: 10,
//     paddingTop: 10,
//     borderTopWidth: 1,
//     borderTopColor: '#eee',
//   },
//   footerText: {
//     fontSize: 12,
//     color: '#888',
//     textAlign: 'center',
//     fontStyle: 'italic',
//   },
// });
