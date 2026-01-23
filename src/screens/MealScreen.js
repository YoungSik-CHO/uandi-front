import { Ionicons } from "@expo/vector-icons";
import React, { useEffect, useState } from "react";
import {
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  TouchableWithoutFeedback,
  View,
} from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";
import { useSafeAreaInsets } from "react-native-safe-area-context";

// ★ DB 연결 도구
import { supabase } from "../lib/supabase";

LocaleConfig.locales["kr"] = {
  monthNames: [
    "1월",
    "2월",
    "3월",
    "4월",
    "5월",
    "6월",
    "7월",
    "8월",
    "9월",
    "10월",
    "11월",
    "12월",
  ],
  monthNamesShort: [
    "1월",
    "2월",
    "3월",
    "4월",
    "5월",
    "6월",
    "7월",
    "8월",
    "9월",
    "10월",
    "11월",
    "12월",
  ],
  dayNames: [
    "일요일",
    "월요일",
    "화요일",
    "수요일",
    "목요일",
    "금요일",
    "토요일",
  ],
  dayNamesShort: ["일", "월", "화", "수", "목", "금", "토"],
  today: "오늘",
};
LocaleConfig.defaultLocale = "kr";

export default function MealScreen() {
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [mealsData, setMealsData] = useState({});

  // 입력 상태들
  const [breakfast, setBreakfast] = useState("");
  const [lunch, setLunch] = useState("");
  const [dinner, setDinner] = useState("");
  const [snack, setSnack] = useState("");

  const [modalVisible, setModalVisible] = useState(false);

  // 1. DB에서 식단 데이터 불러오기 (SELECT)
  useEffect(() => {
    fetchMeals();
  }, []);

  const fetchMeals = async () => {
    try {
      const { data, error } = await supabase.from("meal_diary").select("*");

      if (error) {
        console.error("DB 에러:", error);
        return;
      }

      // DB 데이터 -> 앱 상태로 변환
      const formattedData = {};
      if (data) {
        data.forEach((row) => {
          formattedData[row.date] = {
            breakfast: row.breakfast || "",
            lunch: row.lunch || "",
            dinner: row.dinner || "",
            snack: row.snack || "",
          };
        });
      }
      setMealsData(formattedData);
    } catch (e) {
      console.error("불러오기 실패:", e);
    }
  };

  const onDayPress = (day) => {
    setSelectedDate(day.dateString);
  };

  const openModal = () => {
    const data = mealsData[selectedDate] || {
      breakfast: "",
      lunch: "",
      dinner: "",
      snack: "",
    };
    setBreakfast(data.breakfast);
    setLunch(data.lunch);
    setDinner(data.dinner);
    setSnack(data.snack);
    setModalVisible(true);
  };

  // 2. DB에 저장하기 (UPSERT)
  const saveMeal = async () => {
    if (!selectedDate) return;

    // 화면 먼저 업데이트
    const newDailyData = { breakfast, lunch, dinner, snack };
    const newData = { ...mealsData, [selectedDate]: newDailyData };
    setMealsData(newData);
    setModalVisible(false);
    Keyboard.dismiss();

    try {
      // Supabase 저장
      const { error } = await supabase.from("meal_diary").upsert(
        {
          date: selectedDate,
          breakfast,
          lunch,
          dinner,
          snack,
        },
        { onConflict: "date" },
      );

      if (error) {
        Alert.alert("저장 실패", error.message);
      }
    } catch (e) {
      Alert.alert("오류", "DB 저장 실패");
    }
  };

  const currentMeal = mealsData[selectedDate] || {
    breakfast: "",
    lunch: "",
    dinner: "",
    snack: "",
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>🍚 이찬이 이유식 기록</Text>
      </View>

      <View style={styles.calendarWrapper}>
        <Calendar
          onDayPress={onDayPress}
          markedDates={{
            [selectedDate]: { selected: true, selectedColor: "#4ECDC4" },
            ...Object.keys(mealsData).reduce((acc, date) => {
              const d = mealsData[date];
              // 밥이나 간식을 먹었으면 점 찍기
              if (d && (d.breakfast || d.lunch || d.dinner || d.snack)) {
                acc[date] = {
                  marked: true,
                  dotColor: "#4ECDC4",
                  selected: date === selectedDate,
                  selectedColor: "#4ECDC4",
                };
              }
              return acc;
            }, {}),
          }}
          monthFormat={"yyyy년 MM월"}
          theme={{
            todayTextColor: "#4ECDC4",
            arrowColor: "#4ECDC4",
            textDayFontWeight: "bold",
            textMonthFontWeight: "bold",
            textDayHeaderFontWeight: "bold",
          }}
        />
      </View>

      <View style={styles.previewContainer}>
        <View style={styles.previewHeader}>
          <Text style={styles.previewDate}>
            {selectedDate.split("-")[1]}월 {selectedDate.split("-")[2]}일 메뉴
          </Text>
        </View>

        <ScrollView style={styles.previewContent}>
          <View style={styles.mealCard}>
            <View style={styles.mealIconBox}>
              <Text style={styles.mealIcon}>☀️</Text>
            </View>
            <View style={styles.mealTextBox}>
              <Text style={styles.mealLabel}>아침</Text>
              <Text style={styles.mealText}>
                {currentMeal.breakfast || "기록 없음"}
              </Text>
            </View>
          </View>

          <View style={styles.mealCard}>
            <View style={styles.mealIconBox}>
              <Text style={styles.mealIcon}>⛅</Text>
            </View>
            <View style={styles.mealTextBox}>
              <Text style={styles.mealLabel}>점심</Text>
              <Text style={styles.mealText}>
                {currentMeal.lunch || "기록 없음"}
              </Text>
            </View>
          </View>

          <View style={styles.mealCard}>
            <View style={styles.mealIconBox}>
              <Text style={styles.mealIcon}>🌙</Text>
            </View>
            <View style={styles.mealTextBox}>
              <Text style={styles.mealLabel}>저녁</Text>
              <Text style={styles.mealText}>
                {currentMeal.dinner || "기록 없음"}
              </Text>
            </View>
          </View>

          <View style={styles.mealCard}>
            <View style={[styles.mealIconBox, { backgroundColor: "#FFF5F5" }]}>
              <Text style={styles.mealIcon}>🍭</Text>
            </View>
            <View style={styles.mealTextBox}>
              <Text style={styles.mealLabel}>간식</Text>
              <Text style={styles.mealText}>
                {currentMeal.snack || "기록 없음"}
              </Text>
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
          behavior={Platform.OS === "ios" ? "padding" : "height"}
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

            <Text style={styles.inputLabel}>🍭 간식 (선택)</Text>
            <TextInput
              style={[styles.textInput, { height: 80 }]}
              placeholder="간식 메뉴"
              value={snack}
              onChangeText={setSnack}
              multiline={true}
            />
            <View style={{ height: 100 }} />
          </ScrollView>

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
  container: { flex: 1, backgroundColor: "#FDFDFD" },
  header: {
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: "#fff",
    borderBottomWidth: 1,
    borderBottomColor: "#f0f0f0",
  },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#333" },
  calendarWrapper: {
    backgroundColor: "#fff",
    borderBottomLeftRadius: 20,
    borderBottomRightRadius: 20,
    paddingBottom: 10,
    elevation: 3,
    shadowColor: "#000",
    shadowOpacity: 0.05,
    shadowOffset: { width: 0, height: 4 },
  },
  previewContainer: { flex: 1, padding: 25 },
  previewHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 15,
  },
  previewDate: { fontSize: 20, fontWeight: "bold", color: "#333" },
  editLink: { color: "#4ECDC4", fontWeight: "bold" },
  previewContent: { flex: 1 },
  mealCard: {
    flexDirection: "row",
    backgroundColor: "#fff",
    borderRadius: 15,
    padding: 15,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: "#f0f0f0",
    alignItems: "center",
  },
  mealIconBox: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: "#F0FDFB",
    justifyContent: "center",
    alignItems: "center",
    marginRight: 15,
  },
  mealIcon: { fontSize: 20 },
  mealTextBox: { flex: 1 },
  mealLabel: { fontSize: 12, color: "#aaa", marginBottom: 2 },
  mealText: { fontSize: 16, color: "#333" },
  fab: {
    position: "absolute",
    right: 20,
    bottom: 30,
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#4ECDC4",
    justifyContent: "center",
    alignItems: "center",
    elevation: 5,
    shadowColor: "#4ECDC4",
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 4 },
  },
  modalOverlay: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  modalContent: {
    height: "85%",
    marginTop: "auto",
    backgroundColor: "#fff",
    borderTopLeftRadius: 25,
    borderTopRightRadius: 25,
    padding: 25,
    elevation: 20,
  },
  modalHandle: {
    width: 40,
    height: 5,
    backgroundColor: "#e0e0e0",
    borderRadius: 3,
    alignSelf: "center",
    marginBottom: 20,
  },
  modalHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 20,
  },
  modalTitle: { fontSize: 20, fontWeight: "bold", color: "#333" },
  inputLabel: {
    fontSize: 14,
    fontWeight: "bold",
    color: "#666",
    marginBottom: 5,
    marginTop: 10,
  },
  textInput: {
    backgroundColor: "#F7F7F7",
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    marginBottom: 10,
  },
  buttonContainer: {
    position: "absolute",
    bottom: 30,
    left: 25,
    right: 25,
  },
  saveButton: {
    backgroundColor: "#4ECDC4",
    padding: 18,
    borderRadius: 15,
    alignItems: "center",
  },
  saveButtonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
});
