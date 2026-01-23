import { Ionicons } from "@expo/vector-icons";
import * as WebBrowser from "expo-web-browser";
import React, { useEffect, useState } from "react";
import {
  Alert,
  FlatList,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Modal,
  TextInput,
  ScrollView,
  Linking,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { supabase } from '../lib/supabase'; 
import { API_URL } from "@env";

export default function HotDealScreen() {
  const insets = useSafeAreaInsets();
  const [deals, setDeals] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  
  // 키워드 관련 상태
  const [keywordModalVisible, setKeywordModalVisible] = useState(false);
  const [keywords, setKeywords] = useState([]); 
  const [keywordInput, setKeywordInput] = useState("");

  // 수동 동기화 관련 상태
  const [syncConfirmVisible, setSyncConfirmVisible] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);

  const SERVER_URL = `${API_URL}/api/hotdeals`;
  const CRAWL_URL = `${API_URL}/api/crawl/now`;

  useEffect(() => {
    fetchDeals();
    loadKeywords();
  }, []);

  // 1. 키워드 조회 (SELECT)
  const loadKeywords = async () => {
    try {
      const { data, error } = await supabase
        .from('hotdeals_keyword')
        .select('*')
        .order('created_at', { ascending: true });

      if (error) throw error;
      
      if (data) {
        setKeywords(data); 
      }
    } catch (e) {
      console.error("키워드 불러오기 실패", e);
      Alert.alert("오류", "키워드를 불러오지 못했어요.");
    }
  };

  // 2. 키워드 추가 (INSERT)
  const addKeyword = async () => {
    if (keywordInput.trim() === "") return;
    const newKeywordText = keywordInput.trim();
    setKeywordInput(""); 

    try {
      const tempId = Date.now();
      const optimisticKeyword = { id: tempId, keyword: newKeywordText };
      setKeywords(prev => [...prev, optimisticKeyword]);

      const { data, error } = await supabase
        .from('hotdeals_keyword')
        .insert([{ keyword: newKeywordText }])
        .select();

      if (error) throw error;

      if (data) {
        setKeywords(prev => prev.map(k => k.id === tempId ? data[0] : k));
      }
    } catch (e) {
      console.error("키워드 저장 실패", e);
      Alert.alert("오류", "키워드 저장에 실패했어요.");
      loadKeywords(); 
    }
  };

  // 3. 키워드 삭제 (DELETE)
  const removeKeyword = async (id) => {
    try {
      setKeywords(prev => prev.filter(k => k.id !== id));

      const { error } = await supabase
        .from('hotdeals_keyword')
        .delete()
        .eq('id', id);

      if (error) throw error;
    } catch (e) {
      console.error("키워드 삭제 실패", e);
      Alert.alert("오류", "키워드 삭제에 실패했어요.");
      loadKeywords(); 
    }
  };

  const handleManualSync = async () => {
    setSyncConfirmVisible(false); 
    setIsSyncing(true); 

    try {
      const response = await fetch(CRAWL_URL, { method: 'POST' }); 
      if (response.ok) {
        Alert.alert("완료", "최신 핫딜 정보를 가져왔어요!");
        await fetchDeals();
      } else {
        throw new Error("서버 응답 오류");
      }
    } catch (e) {
      console.error("수동 동기화 실패", e);
      Alert.alert("실패", "최신 정보를 가져오지 못했어요.");
    } finally {
      setIsSyncing(false);
    }
  };

  const fetchDeals = async () => {
    setRefreshing(true);
    try {
      console.log("요청 주소:", SERVER_URL);
      const response = await fetch(SERVER_URL);
      const json = await response.json();
      setDeals(json);
    } catch (error) {
      console.error(error);
      Alert.alert("연결 실패", "서버 접속이 원활하지 않아요.");
    } finally {
      setRefreshing(false);
    }
  };

  const openLink = async (url) => {
    if (!url) return;
    try {
      // url이 http로 시작하는지 확인 (Linking은 프로토콜이 필수)
      const formattedUrl = url.startsWith('http') ? url : `https://${url}`;
      const supported = await Linking.canOpenURL(formattedUrl);
      
      if (supported) {
        await Linking.openURL(formattedUrl);
      } else {
        // 모바일 기기 브라우저가 안 뜰 경우 인앱 브라우저 시도
        await WebBrowser.openBrowserAsync(formattedUrl);
      }
    } catch (e) {
      console.error("링크 열기 실패", e);
      Alert.alert("오류", "외부 브라우저를 열 수 없어요.");
    }
  };

  const renderItem = ({ item }) => (
    <TouchableOpacity style={styles.card} onPress={() => openLink(item.link)}>
      <View style={styles.cardHeader}>
        <View style={styles.mallBadge}>
          <Text style={styles.mallText}>{item.mall}</Text>
        </View>
        <Text style={styles.dateText}>{item.date}</Text>
      </View>

      <Text style={styles.titleText} numberOfLines={2}>
        {item.title}
      </Text>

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
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>🔥 실시간 육아 핫딜</Text>
        <View style={styles.headerIcons}>
          <TouchableOpacity onPress={() => setSyncConfirmVisible(true)} style={{ marginRight: 15 }}>
            <Ionicons name="sync-outline" size={24} color="#333" />
          </TouchableOpacity>
          <TouchableOpacity onPress={() => setKeywordModalVisible(true)}>
            <Ionicons name="settings-outline" size={24} color="#333" />
          </TouchableOpacity>
        </View>
      </View>

      <FlatList
        data={deals}
        renderItem={renderItem}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={fetchDeals}
            tintColor="#FF6B6B"
          />
        }
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>데이터를 가져오는 중...</Text>
            <Text style={styles.emptySubText}>
              서버가 켜져 있는지 확인해주세요!
            </Text>
          </View>
        }
      />

      {/* 수동 동기화 확인 모달 */}
      <Modal
        animationType="fade"
        transparent={true}
        visible={syncConfirmVisible}
        onRequestClose={() => setSyncConfirmVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={[styles.modalContent, { width: '80%', padding: 25 }]}>
            <Text style={styles.confirmTitle}>핫딜 새로고침</Text>
            <Text style={styles.confirmMessage}>
              실시간 핫딜 정보를{"\n"}
지금 바로 갱신하시겠습니까?
            </Text>
            <View style={styles.confirmButtonContainer}>
              <TouchableOpacity 
                style={styles.cancelButton}
                onPress={() => setSyncConfirmVisible(false)}
              >
                <Text style={styles.cancelButtonText}>취소</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.confirmButton}
                onPress={handleManualSync}
              >
                <Text style={styles.confirmButtonText}>확인</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* 키워드 설정 모달 */}
      <Modal
        animationType="slide"
        transparent={true}
        visible={keywordModalVisible}
        onRequestClose={() => setKeywordModalVisible(false)}
      >
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>키워드 알림 설정</Text>
              <TouchableOpacity onPress={() => setKeywordModalVisible(false)}>
                <Ionicons name="close" size={24} color="#333" />
              </TouchableOpacity>
            </View>

            <View style={styles.inputContainer}>
              <TextInput
                style={styles.input}
                placeholder="키워드 입력 (예: 기저귀)"
                value={keywordInput}
                onChangeText={setKeywordInput}
                onSubmitEditing={addKeyword}
              />
              <TouchableOpacity style={styles.addButton} onPress={addKeyword}>
                <Ionicons name="add" size={24} color="#fff" />
              </TouchableOpacity>
            </View>

            <ScrollView style={styles.keywordList}>
              <View style={styles.hashtagContainer}>
                {keywords.map((item) => (
                  <TouchableOpacity 
                    key={item.id} 
                    style={styles.hashtag} 
                    onPress={() => removeKeyword(item.id)}
                  >
                    <Text style={styles.hashtagText}>#{item.keyword}</Text>
                    <Ionicons name="close-circle" size={16} color="#fff" style={{marginLeft: 5}} />
                  </TouchableOpacity>
                ))}
              </View>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#F5F5F5" },
  header: {
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#333" },
  headerIcons: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  listContainer: { padding: 20 },
  card: {
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 20,
    marginBottom: 15,
    elevation: 2,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 2 },
  },
  cardHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 10,
  },
  mallBadge: {
    backgroundColor: "#F0F0F0",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 5,
  },
  mallText: { fontSize: 12, color: "#666", fontWeight: "bold" },
  dateText: { fontSize: 12, color: "#aaa" },
  titleText: {
    fontSize: 16,
    fontWeight: "bold",
    color: "#333",
    marginBottom: 10,
    lineHeight: 22,
  },
  cardFooter: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  priceText: { fontSize: 18, fontWeight: "bold", color: "#FF6B6B" },
  hotBadge: {
    flexDirection: "row",
    alignItems: "center",
    backgroundColor: "#FF6B6B",
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
  },
  hotText: { color: "#fff", fontSize: 11, fontWeight: "bold", marginLeft: 3 },
  emptyState: { alignItems: "center", marginTop: 100 },
  emptyText: { fontSize: 16, color: "#888", marginBottom: 5 },
  emptySubText: { fontSize: 14, color: "#aaa" },
  
  // 모달 스타일
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    width: '85%',
    backgroundColor: '#fff',
    borderRadius: 20,
    padding: 20,
    elevation: 5,
    maxHeight: '60%',
  },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 20,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  inputContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  input: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    borderRadius: 10,
    paddingHorizontal: 15,
    height: 45,
    marginRight: 10,
  },
  addButton: {
    width: 45,
    height: 45,
    borderRadius: 10,
    backgroundColor: '#FF6B6B',
    justifyContent: 'center',
    alignItems: 'center',
  },
  keywordList: {
    maxHeight: 300,
  },
  hashtagContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  hashtag: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FF6B6B',
    borderRadius: 20,
    paddingHorizontal: 12,
    paddingVertical: 8,
    margin: 5,
  },
  hashtagText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 14,
  },

  // 확인 모달 스타일
  confirmTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 10,
    textAlign: 'center',
  },
  confirmMessage: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
    marginBottom: 20,
    lineHeight: 24,
  },
  confirmButtonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  cancelButton: {
    flex: 1,
    backgroundColor: '#eee',
    paddingVertical: 12,
    borderRadius: 10,
    marginRight: 10,
    alignItems: 'center',
  },
  confirmButton: {
    flex: 1,
    backgroundColor: '#FF6B6B',
    paddingVertical: 12,
    borderRadius: 10,
    alignItems: 'center',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: 'bold',
    fontSize: 16,
  },
  confirmButtonText: {
    color: '#fff',
    fontWeight: 'bold',
    fontSize: 16,
  },
});