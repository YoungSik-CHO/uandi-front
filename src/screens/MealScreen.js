import React, { useState, useEffect } from 'react';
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
  Alert,
} from 'react-native';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';

// 달력 설정
LocaleConfig.locales['kr'] = {
  monthNames: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  monthNamesShort: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  dayNames: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  dayNamesShort: ['일', '월', '화', '수', '목', '금', '토'],
  today: '오늘',
};
LocaleConfig.defaultLocale = 'kr';

const STORAGE_KEY = '@meal_diary_data';

export default function MealScreen() {
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [mealsData, setMealsData] = useState({});
  
  // 상태: 아침, 점심, 저녁 + ★간식 추가
  const [breakfast, setBreakfast] = useState('');
  const [lunch, setLunch] = useState('');
  const [dinner, setDinner] = useState('');
  const [snack, setSnack] = useState(''); // 간식 상태
  
  const [modalVisible, setModalVisible] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const jsonValue = await AsyncStorage.getItem(STORAGE_KEY);
      if (jsonValue != null) {
        setMealsData(JSON.parse(jsonValue));
      }
    } catch (e) {
      console.error("불러오기 실패:", e);
    }
  };

  const onDayPress = (day) => {
    setSelectedDate(day.dateString);
  };

  const openModal = () => {
    // 간식 데이터도 불러오기 (없으면 빈 문자열)
    const data = mealsData[selectedDate] || { breakfast: '', lunch: '', dinner: '', snack: '' };
    setBreakfast(data.breakfast || '');
    setLunch(data.lunch || '');
    setDinner(data.dinner || '');
    setSnack(data.snack || '');
    setModalVisible(true);
  };

  const saveMeal = async () => {
    if (!selectedDate) return;
    
    // ★ 간식(snack)까지 포함해서 저장
    const newDailyData = { breakfast, lunch, dinner, snack };
    const newData = { ...mealsData, [selectedDate]: newDailyData };
    
    setMealsData(newData);
    setModalVisible(false);
    Keyboard.dismiss();

    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(newData));
    } catch (e) {
      Alert.alert("오류", "저장 실패");
    }
  };

  const currentMeal = mealsData[selectedDate] || { breakfast: '', lunch: '', dinner: '', snack: '' };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerTitle}>🍚 이찬이 이유식 기록</Text>
      </View>

      <View style={styles.calendarWrapper}>
        <Calendar
          onDayPress={onDayPress}
          markedDates={{
            [selectedDate]: { selected: true, selectedColor: '#4ECDC4' },
            ...Object.keys(mealsData).reduce((acc, date) => {
              const d = mealsData[date];
              // 밥이나 ★간식을 조금이라도 먹었으면 점 찍기
              if (d && (d.breakfast || d.lunch || d.dinner || d.snack)) {
                acc[date] = { 
                  marked: true, 
                  dotColor: '#4ECDC4', 
                  selected: date === selectedDate, 
                  selectedColor: '#4ECDC4' 
                };
              }
              return acc;
            }, {})
          }}
          theme={{
            todayTextColor: '#4ECDC4',
            arrowColor: '#4ECDC4',
            textDayFontWeight: 'bold',
            textMonthFontWeight: 'bold',
            textDayHeaderFontWeight: 'bold',
          }}
        />
      </View>

      <View style={styles.previewContainer}>
        <View style={styles.previewHeader}>
          <Text style={styles.previewDate}>
            {selectedDate.split('-')[1]}월 {selectedDate.split('-')[2]}일 메뉴
          </Text>
          <TouchableOpacity onPress={openModal}>
            <Text style={styles.editLink}>기록하기</Text>
          </TouchableOpacity>
        </View>
        
        <ScrollView style={styles.previewContent}>
          {/* 아침 */}
          <View style={styles.mealCard}>
            <View style={styles.mealIconBox}><Text style={styles.mealIcon}>☀️</Text></View>
            <View style={styles.mealTextBox}>
              <Text style={styles.mealLabel}>아침</Text>
              <Text style={styles.mealText}>{currentMeal.breakfast || '기록 없음'}</Text>
            </View>
          </View>
          
          {/* 점심 */}
          <View style={styles.mealCard}>
            <View style={styles.mealIconBox}><Text style={styles.mealIcon}>⛅</Text></View>
            <View style={styles.mealTextBox}>
              <Text style={styles.mealLabel}>점심</Text>
              <Text style={styles.mealText}>{currentMeal.lunch || '기록 없음'}</Text>
            </View>
          </View>

          {/* 저녁 */}
          <View style={styles.mealCard}>
            <View style={styles.mealIconBox}><Text style={styles.mealIcon}>🌙</Text></View>
            <View style={styles.mealTextBox}>
              <Text style={styles.mealLabel}>저녁</Text>
              <Text style={styles.mealText}>{currentMeal.dinner || '기록 없음'}</Text>
            </View>
          </View>

          {/* ★ 간식 (데이터가 있을 때만 보여줌 or '기록 없음'으로 보여줌) */}
          {/* 간식은 선택사항이라, 입력된 내용이 있을 때만 카드를 띄우거나, 비어있어도 보여줄 수 있습니다. */}
          {/* 여기서는 일관성을 위해 보여주되, 아이콘을 사탕으로! */}
          <View style={styles.mealCard}>
            <View style={[styles.mealIconBox, { backgroundColor: '#FFF5F5' }]}><Text style={styles.mealIcon}>🍭</Text></View>
            <View style={styles.mealTextBox}>
              <Text style={styles.mealLabel}>간식</Text>
              <Text style={styles.mealText}>{currentMeal.snack || '기록 없음'}</Text>
            </View>
          </View>

        </ScrollView>
      </View>

      <TouchableOpacity style={styles.fab} onPress={openModal}>
        <Ionicons name="restaurant" size={28} color="white" />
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
            <Text style={styles.modalTitle}>{selectedDate} 식단 📝</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}>
              <Ionicons name="close-circle" size={28} color="#ddd" />
            </TouchableOpacity>
          </View>

          <ScrollView>
            <Text style={styles.inputLabel}>☀️ 아침</Text>
            <TextInput
              style={styles.textInput}
              placeholder="아침 메뉴"
              value={breakfast}
              onChangeText={setBreakfast}
            />
            
            <Text style={styles.inputLabel}>⛅ 점심</Text>
            <TextInput
              style={styles.textInput}
              placeholder="점심 메뉴"
              value={lunch}
              onChangeText={setLunch}
            />

            <Text style={styles.inputLabel}>🌙 저녁</Text>
            <TextInput
              style={styles.textInput}
              placeholder="저녁 메뉴"
              value={dinner}
              onChangeText={setDinner}
            />

            {/* ★ 간식 입력창 추가 */}
            <Text style={styles.inputLabel}>🍭 간식 (선택)</Text>
            <TextInput
              style={[styles.textInput, { height: 80 }]} // 간식은 길게 쓸 수 있게
              placeholder="간식 메뉴 (여러 번 먹었다면 줄바꿈으로 기록)"
              value={snack}
              onChangeText={setSnack}
              multiline={true} // ★ 여러 줄 입력 가능!
            />
            
            {/* 키보드 가림 방지용 여백 */}
            <View style={{ height: 100 }} />
          </ScrollView>

          {/* 저장 버튼은 ScrollView 밖에 두거나 안에 두어 스크롤되게 함 */}
          {/* 여기선 둥둥 떠있게 배치 */}
          <View style={styles.buttonContainer}>
             <TouchableOpacity style={styles.saveButton} onPress={saveMeal}>
              <Text style={styles.saveButtonText}>저장 완료</Text>
            </TouchableOpacity>
          </View>
          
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
  editLink: { color: '#4ECDC4', fontWeight: 'bold' },
  previewContent: { flex: 1 },
  
  mealCard: { 
    flexDirection: 'row', backgroundColor: '#fff', 
    borderRadius: 15, padding: 15, marginBottom: 10,
    borderWidth: 1, borderColor: '#f0f0f0',
    alignItems: 'center'
  },
  mealIconBox: { 
    width: 40, height: 40, borderRadius: 20, backgroundColor: '#F0FDFB', 
    justifyContent: 'center', alignItems: 'center', marginRight: 15 
  },
  mealIcon: { fontSize: 20 },
  mealTextBox: { flex: 1 },
  mealLabel: { fontSize: 12, color: '#aaa', marginBottom: 2 },
  mealText: { fontSize: 16, color: '#333' },

  fab: {
    position: 'absolute', right: 20, bottom: 30,
    width: 60, height: 60, borderRadius: 30, backgroundColor: '#4ECDC4',
    justifyContent: 'center', alignItems: 'center',
    elevation: 5, shadowColor: '#4ECDC4', shadowOpacity: 0.4, shadowOffset: { width: 0, height: 4 },
  },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.4)' },
  modalContent: {
    height: '85%', marginTop: 'auto', backgroundColor: '#fff',
    borderTopLeftRadius: 25, borderTopRightRadius: 25, padding: 25, elevation: 20,
  },
  modalHandle: { width: 40, height: 5, backgroundColor: '#e0e0e0', borderRadius: 3, alignSelf: 'center', marginBottom: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold', color: '#333' },
  
  inputLabel: { fontSize: 14, fontWeight: 'bold', color: '#666', marginBottom: 5, marginTop: 10 },
  textInput: {
    backgroundColor: '#F7F7F7', borderRadius: 12, padding: 15,
    fontSize: 16, marginBottom: 10,
  },
  buttonContainer: {
    position: 'absolute', bottom: 30, left: 25, right: 25,
  },
  saveButton: { backgroundColor: '#4ECDC4', padding: 18, borderRadius: 15, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontSize: 18, fontWeight: 'bold' },
});