import { Button, FlatList, StyleSheet, Text, TouchableOpacity, View } from 'react-native';

const recentApplications = [
  { id: '1', company: 'Company A', status: 'Applied', date: '2021-10-01' },
  { id: '2', company: 'Company B', status: 'Interview', date: '2021-09-25' },
  { id: '3', company: 'Company C', status: 'Offer', date: '2021-09-20' },
];

const avgResponseTimes = [
  { company: 'Company A', days: 2 },
  { company: 'Company B', days: 3 },
];

export default function AnalyticsScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.header}>Analytics Page</Text>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Recent Applications</Text>
        <FlatList
          data={recentApplications}
          keyExtractor={item => item.id}
          renderItem={({ item }) => (
            <View style={styles.appRow}>
              <Text style={styles.appCompany}>{item.company}</Text>
              <Text>{item.status}</Text>
              <Text>{item.date}</Text>
            </View>
          )}
        />
      </View>
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Average Response Time</Text>
        {avgResponseTimes.map((item, idx) => (
          <Text key={idx}>{item.company}: {item.days} days</Text>
        ))}
      </View>
      <View style={styles.filterRow}>
        <TouchableOpacity style={styles.filterButton}><Text>All</Text></TouchableOpacity>
        <TouchableOpacity style={styles.filterButton}><Text>Interviews</Text></TouchableOpacity>
        <TouchableOpacity style={styles.filterButton}><Text>Offers</Text></TouchableOpacity>
        <TouchableOpacity style={styles.filterButton}><Text>Rejections</Text></TouchableOpacity>
      </View>
      <View style={styles.exportRow}>
        <Button title="Share" onPress={() => {}} />
        <Button title="Print" onPress={() => {}} />
        <Button title="Export Data" onPress={() => {}} />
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
  appRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 8,
    backgroundColor: '#fff',
    borderRadius: 8,
    padding: 8,
    borderWidth: 1,
    borderColor: '#eee',
  },
  appCompany: {
    fontWeight: 'bold',
  },
  filterRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    marginBottom: 24,
    gap: 8,
  },
  filterButton: {
    backgroundColor: '#f0f0f0',
    borderRadius: 16,
    paddingVertical: 8,
    paddingHorizontal: 16,
    marginHorizontal: 4,
  },
  exportRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 12,
  },
}); 