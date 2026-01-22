import React, { useState, useEffect } from 'react'; // useEffect 추가
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  KeyboardAvoidingView,
  Platform,
  TouchableWithoutFeedback,
  Keyboard,
  Modal,
  ScrollView,
  Alert, // 알림창용
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage'; // ★ 저장소 임포트

// 달력 설정 (기존과 동일)
LocaleConfig.locales['kr'] = {
  monthNames: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  monthNamesShort: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  dayNames: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  dayNamesShort: ['일', '월', '화', '수', '목', '금', '토'],
  today: '오늘',
};
LocaleConfig.defaultLocale = 'kr';

// ★ 저장할 때 쓸 키값 (상수)
const STORAGE_KEY = '@baby_diary_data';

export default function BabyDiaryScreen() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [text, setText] = useState('');
  const [diaryData, setDiaryData] = useState({});
  const [modalVisible, setModalVisible] = useState(false);

  // ★ 1. 앱 켜지면 저장된 데이터 불러오기
  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
      if (jsonValue != null) {
        setDiaryData(JSON.parse(jsonValue));
      }
    } catch (e) {
      console.error("불러오기 실패:", e);
    }
  };

  const onDayPress = (day) => {
    setSelectedDate(day.dateString);
  };

  const openModal = () => {
    setText(diaryData[selectedDate] || '');
    setModalVisible(true);
  };

  // ★ 2. 저장 버튼 (AsyncStorage에 저장)
  const saveDiary = async () => {
    if (!selectedDate) return;
    
    // 현재 상태 업데이트
    const newData = { ...diaryData, [selectedDate]: text };
    setDiaryData(newData);
    setModalVisible(false);
    Keyboard.dismiss();

    // 내폰에 영구 저장
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
      // Alert.alert("저장 완료", "일기가 안전하게 저장되었어요! 💾");
    } catch (e) {
      Alert.alert("오류", "저장에 실패했습니다 ㅠㅠ");
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>👶 이찬이 육아일기</Text>
      </View>

      <View style={styles.calendarWrapper}>
        <Calendar
          onDayPress={onDayPress}
          markedDates={{
            [selectedDate]: { selected: true, selectedColor: '#FF6B6B' },
            ...Object.keys(diaryData).reduce((acc, date) => {
              // 내용이 있는 날짜만 점 찍기
              if (diaryData[date] && diaryData[date].trim() !== "") {
                acc[date] = { 
                  marked: true, 
                  dotColor: '#FF6B6B', 
                  selected: date === selectedDate, 
                  selectedColor: '#FF6B6B' 
                };
              }
              return acc;
            }, {})
          }}
          theme={{
            todayTextColor: '#FF6B6B',
            arrowColor: '#FF6B6B',
            textDayFontWeight: 'bold',
            textMonthFontWeight: 'bold',
            textDayHeaderFontWeight: 'bold',
          }}
        />
      </View>

      <View style={styles.previewContainer}>
        <View style={styles.previewHeader}>
          <Text style={styles.previewDate}>
            {selectedDate.split('-')[1]}월 {selectedDate.split('-')[2]}일 기록
          </Text>
          {diaryData[selectedDate] ? (
            <TouchableOpacity onPress={openModal}>
              <Text style={styles.editLink}>수정</Text>
            </TouchableOpacity>
          ) : null}
        </View>
        
        <ScrollView style={styles.previewContent}>
          {diaryData[selectedDate] ? (
            <Text style={styles.diaryText}>{diaryData[selectedDate]}</Text>
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>작성된 내용이 없어요.</Text>
              <Text style={styles.emptySubText}>+ 버튼을 눌러 기록해주세요!</Text>
            </View>
          )}
        </ScrollView>
      </View>

      <TouchableOpacity style={styles.fab} onPress={openModal}>
        <Ionicons name="pencil" size={28} color="white" />
      </TouchableOpacity>

      <Modal
        animationType="slide"
        transparent={true}
        visible={modalVisible}
        onRequestClose={() => setModalVisible(false)}
      >
        <TouchableWithoutFeedback onPress={() => setModalVisible(false)}>
          <View style={styles.modalOverlay} />
        </TouchableWithoutFeedback>

        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
          style={styles.modalContent}
        >
          <View style={styles.modalHandle} />
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedDate} 작성 중 ✏️</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close-circle" size={28} color="#ddd" />
            </TouchableOpacity>
          </View>

          <TextInput
            style={styles.textInput}
            placeholder="오늘 이찬이는 어땠나요?&#13;&#10;(키/몸무게/수유량/특이사항 등)"
            placeholderTextColor="#bbb"
            multiline
            value={text}
            onChangeText={setText}
            autoFocus={true}
          />

          <TouchableOpacity style={styles.saveButton} onPress={saveDiary}>
            <Text style={styles.saveButtonText}>저장 완료</Text>
          </TouchableOpacity>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FDFDFD' },
  header: { paddingTop: 60, paddingBottom: 15, paddingHorizontal: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  calendarWrapper: {
    backgroundColor: '#fff',
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingBottom: 10,
    elevation: 3,
    shadowColor: '#000', shadowOpacity: 0.05, shadowOffset: { width: 0, height: 4 },
  },
  previewContainer: { flex: 1, padding: 25 },
  previewHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 15 },
  previewDate: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  editLink: { color: '#FF6B6B', fontWeight: 'bold' },
  previewContent: { flex: 1 },
  diaryText: { fontSize: 16, color: '#444', lineHeight: 24 },
  emptyState: { flex: 1, justifyContent: 'center', alignItems: 'center', marginTop: 50, opacity: 0.5 },
  emptyText: { fontSize: 16, fontWeight: 'bold', color: '#888', marginBottom: 5 },
  emptySubText: { fontSize: 14, color: '#aaa' },
  fab: {
    position: 'absolute', right: 20, bottom: 30,
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#FF6B6B',
    justifyContent: 'center', alignItems: 'center',
    elevation: 5, shadowColor: '#FF6B6B', shadowOpacity: 0.4, shadowOffset: { width: 0, height: 4 },
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  modalContent: {
    height: '80%', marginTop: 'auto', backgroundColor: '#fff',
    borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 25, elevation: 20,
  },
  modalHandle: { width: 40, height: 5, backgroundColor: '#e0e0e0', borderRadius: 3, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  textInput: {
    flex: 1, backgroundColor: '#F7F7F7', borderRadius: 15, padding: 20,
    fontSize: 17, lineHeight: 24, textAlignVertical: 'top', marginBottom: 20,
  },
  saveButton: { backgroundColor: '#FF6B6B', padding: 18, borderRadius: 15, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});