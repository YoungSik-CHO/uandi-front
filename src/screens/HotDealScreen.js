import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
  RefreshControl,
  Alert
} from 'react-native';
import * as WebBrowser from 'expo-web-browser'; // 브라우저 기능
import { Ionicons } from '@expo/vector-icons';

export default function HotDealScreen() {
  const [deals, setDeals] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  // ★ 중요: 여기에 아까 확인한 PC IP 주소를 넣으세요!
  // 예: const API_URL = 'http://192.168.0.64:8000/hotdeals';
  const API_URL = 'http://192.168.0.64:8000/hotdeals'; 

  useEffect(() => {
    fetchDeals();
  }, []);

  const fetchDeals = async () => {
    setRefreshing(true);
    try {
      const response = await fetch(API_URL);
      const json = await response.json();
      setDeals(json);
    } catch (error) {
      console.error(error);
      Alert.alert("연결 실패", "서버를 찾을 수 없어요. IP를 확인해주세요.");
    } finally {
      setRefreshing(false);
    }
  };

  // ★ 아까 사라졌던 범인! (링크 여는 함수)
  const openLink = async (url) => {
    if (!url) return;
    try {
      await WebBrowser.openBrowserAsync(url);
    } catch (e) {
      Alert.alert("오류", "링크를 열 수 없어요.");
    }
  };

  const renderItem = ({ item }) => (
    // 클릭 시 openLink 함수 실행
    <TouchableOpacity style={styles.card} onPress={() => openLink(item.link)}>
      <View style={styles.cardHeader}>
        <View style={styles.mallBadge}>
          <Text style={styles.mallText}>{item.mall}</Text>
        </View>
        <Text style={styles.dateText}>{item.date}</Text>
      </View>
      
      <Text style={styles.titleText} numberOfLines={2}>{item.title}</Text>
      
      <View style={styles.cardFooter}>
        <Text style={styles.priceText}>{item.price}</Text>
        {item.isHot && (
          <View style={styles.hotBadge}>
            <Ionicons name="flame" size={12} color="#fff" />
            <Text style={styles.hotText}>인기</Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🔥 실시간 육아 핫딜</Text>
      </View>

      <FlatList
        data={deals}
        renderItem={renderItem}
        keyExtractor={item => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={fetchDeals} tintColor="#FF6B6B" />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>데이터를 가져오는 중...</Text>
            <Text style={styles.emptySubText}>서버가 켜져 있는지 확인해주세요!</Text>
          </View>
        }
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#F5F5F5' },
  header: { paddingTop: 60, paddingBottom: 15, paddingHorizontal: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#eee' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  listContainer: { padding: 20 },
  card: {
    backgroundColor: '#fff', borderRadius: 15, padding: 20, marginBottom: 15,
    elevation: 2, shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 2 },
  },
  cardHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  mallBadge: { backgroundColor: '#F0F0F0', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 5 },
  mallText: { fontSize: 12, color: '#666', fontWeight: 'bold' },
  dateText: { fontSize: 12, color: '#aaa' },
  titleText: { fontSize: 16, fontWeight: 'bold', color: '#333', marginBottom: 10, lineHeight: 22 },
  cardFooter: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  priceText: { fontSize: 18, fontWeight: 'bold', color: '#FF6B6B' },
  hotBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#FF6B6B', paddingHorizontal: 8, paddingVertical: 4, borderRadius: 10 },
  hotText: { color: '#fff', fontSize: 11, fontWeight: 'bold', marginLeft: 3 },
  emptyState: { alignItems: 'center', marginTop: 100 },
  emptyText: { fontSize: 16, color: '#888', marginBottom: 5 },
  emptySubText: { fontSize: 14, color: '#aaa' },
});