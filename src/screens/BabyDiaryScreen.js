import { Ionicons } from "@expo/vector-icons";
import * as ImagePicker from "expo-image-picker"; // 앨범 접근용
import React, { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";
import { Calendar, LocaleConfig } from "react-native-calendars";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Swipeable, GestureHandlerRootView } from "react-native-gesture-handler";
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

const MOODS = [
  { label: "웃음", icon: "happy-outline", value: "happy" },
  { label: "감동", icon: "heart-outline", value: "touched" },
  { label: "힘듦", icon: "sad-outline", value: "hard" },
  { label: "졸림", icon: "moon-outline", value: "sleepy" },
];

export default function BabyDiaryScreen() {
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState(
    new Date().toISOString().split("T")[0],
  );
  const [text, setText] = useState("");
  const [selectedImage, setSelectedImage] = useState(null); // 선택한 이미지 URI
  const [selectedMood, setSelectedMood] = useState(null); // 선택한 기분
  const [diaryData, setDiaryData] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [uploading, setUploading] = useState(false); // 업로드 로딩 상태

  // 투두 복사 관련 상태
  const [copyModalVisible, setCopyModalVisible] = useState(false);
  const [yesterdayTodos, setYesterdayTodos] = useState([]);
  const [selectedCopyTodos, setSelectedCopyTodos] = useState([]);

  // 투두 관련 상태
  const [todos, setTodos] = useState([]);
  const [todoInput, setTodoInput] = useState("");
  const [todoDates, setTodoDates] = useState({}); // 할 일이 있는 날짜들
  const [editingTodoId, setEditingTodoId] = useState(null); // 수정 중인 투두 ID
  const [editingText, setEditingText] = useState(""); // 수정 중인 텍스트

  useEffect(() => {
    fetchDiary();
    fetchTodos(selectedDate); // 초기 로딩 시 오늘 날짜 투두 가져오기
    fetchTodoDates(); // 할 일이 있는 날짜들 마킹용 데이터 가져오기
  }, []);

  const fetchDiary = async () => {
    const { data, error } = await supabase.from("baby_diary").select("*");
    if (error) console.error(error);
    const formattedData = {};
    if (data) {
      data.forEach((row) => {
        // DB의 mood(1~4)를 화면용 값(happy...)으로 변환
        let moodValue = null;
        if (row.mood === 1) moodValue = "happy";
        else if (row.mood === 2) moodValue = "touched";
        else if (row.mood === 3) moodValue = "hard";
        else if (row.mood === 4) moodValue = "sleepy";

        formattedData[row.date] = {
          content: row.content,
          image_url: row.image_url,
          mood: moodValue,
        };
      });
    }
    setDiaryData(formattedData);
  };

  const fetchTodoDates = async () => {
    const { data, error } = await supabase.from('todos').select('date');
    if (data) {
      const dates = {};
      data.forEach(row => { dates[row.date] = true; });
      setTodoDates(dates);
    }
  };

  const fetchTodos = async (date) => {
    const { data, error } = await supabase
      .from("todos")
      .select("*")
      .eq("date", date)
      .order("id", { ascending: true });
    if (error) console.error("투두 불러오기 실패:", error);
    else setTodos(data || []);
  };

  const onDayPress = (day) => {
    setSelectedDate(day.dateString);
    fetchTodos(day.dateString);
  };

  const openCopyModal = async () => {
    const yesterday = new Date(selectedDate);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayStr = yesterday.toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('todos')
      .select('*')
      .eq('date', yesterdayStr)
      .order('id', { ascending: true });
    if (!error && data && data.length > 0) {
      setYesterdayTodos(data);
      setSelectedCopyTodos(data.map(t => t.id));
      setCopyModalVisible(true);
    } else {
      Alert.alert("알림", "어제 기록된 할 일이 없어요.");
    }
  };

  const copyTodos = async () => {
    const todosToCopy = yesterdayTodos.filter(t => selectedCopyTodos.includes(t.id));
    if (todosToCopy.length === 0) { setCopyModalVisible(false); return; }
    const newTodos = todosToCopy.map((t) => ({ date: selectedDate, content: t.content, is_done: false }));
    const { data, error } = await supabase.from('todos').insert(newTodos).select();
    if (error) Alert.alert("복사 실패", error.message);
    else { setTodos([...todos, ...data]); fetchTodoDates(); }
    setCopyModalVisible(false);
  };

  const toggleCopySelection = (id) => {
    if (selectedCopyTodos.includes(id)) setSelectedCopyTodos(prev => prev.filter(tid => tid !== id));
    else setSelectedCopyTodos(prev => [...prev, id]);
  };

  const openModal = (dateStr) => {
    const date = dateStr || selectedDate;
    const data = diaryData[date];
    setText(data ? data.content : "");
    setSelectedImage(data ? data.image_url : null);
    setSelectedMood(data ? data.mood : null);
    setModalVisible(true);
  };

  const deleteImage = () => {
    setSelectedImage(null);
  };

  const renderRightActions = (progress, dragX) => {
    return (
      <TouchableOpacity style={styles.deleteAction} onPress={deleteImage}>
        <Ionicons name="trash-outline" size={30} color="#fff" />
        <Text style={styles.deleteActionText}>삭제</Text>
      </TouchableOpacity>
    );
  };

  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true,
      aspect: [4, 3],
      quality: 0.5,
    });
    if (!result.canceled) setSelectedImage(result.assets[0].uri);
  };

  const uploadImage = async (uri) => {
    if (!uri || uri.startsWith('http')) return uri;
    try {
      const response = await fetch(uri);
      const blob = await response.blob();
      const arrayBuffer = await new Response(blob).arrayBuffer();
      const fileExt = uri.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;
      const { error } = await supabase.storage.from('images').upload(filePath, arrayBuffer, { contentType: `image/${fileExt}` });
      if (error) throw error;
      const { data } = supabase.storage.from('images').getPublicUrl(filePath);
      return data.publicUrl;
    } catch (e) {
      Alert.alert("업로드 실패", e.message);
      return null;
    }
  };

  const saveDiary = async () => {
    if (!selectedDate) return;
    setUploading(true);
    let imageUrl = selectedImage;
    if (selectedImage && !selectedImage.startsWith('http')) {
      imageUrl = await uploadImage(selectedImage);
    } else if (!selectedImage) {
      // 이미지가 삭제된 경우
      imageUrl = null; 
    }
    
    // UI 업데이트용 (문자열)
    const newData = { ...diaryData, [selectedDate]: { content: text, image_url: imageUrl, mood: selectedMood } };
    setDiaryData(newData);

    // DB 저장용 (숫자)
    let moodInt = null;
    if (selectedMood === "happy") moodInt = 1;
    else if (selectedMood === "touched") moodInt = 2;
    else if (selectedMood === "hard") moodInt = 3;
    else if (selectedMood === "sleepy") moodInt = 4;

    const { error } = await supabase.from('baby_diary').upsert([{ date: selectedDate, content: text, image_url: imageUrl, mood: moodInt }], { onConflict: 'date' });
    setUploading(false);
    setModalVisible(false);
    if (error) Alert.alert("저장 실패", error.message);
  };

  const addTodo = async () => {
    if (todoInput.trim() === "") return;
    const newContent = todoInput;
    setTodoInput("");
    const tempId = Date.now();
    const optimisticTodo = { id: tempId, date: selectedDate, content: newContent, is_done: false };
    setTodos((prev) => [...prev, optimisticTodo]);
    const { data, error } = await supabase.from("todos").insert([{ date: selectedDate, content: newContent, is_done: false }]).select();
    if (error) { Alert.alert("저장 실패", error.message); setTodos((prev) => prev.filter((t) => t.id !== tempId)); }
    else if (data) { setTodos((prev) => prev.map((t) => (t.id === tempId ? data[0] : t))); fetchTodoDates(); }
  };

  const toggleTodo = async (id, currentStatus) => {
    setTodos((prev) => prev.map((todo) => todo.id === id ? { ...todo, is_done: !currentStatus } : todo));
    const { error } = await supabase.from("todos").update({ is_done: !currentStatus }).eq("id", id);
    if (error) { console.error("수정 실패:", error); setTodos((prev) => prev.map((todo) => todo.id === id ? { ...todo, is_done: currentStatus } : todo)); }
  };

  const startEditing = (id, text) => { setEditingTodoId(id); setEditingText(text); };

  const saveEditedTodo = async () => {
    if (!editingTodoId || editingText.trim() === "") { setEditingTodoId(null); return; }
    const targetId = editingTodoId;
    const newContent = editingText;
    setTodos(prev => prev.map(t => t.id === targetId ? { ...t, content: newContent } : t));
    setEditingTodoId(null);
    const { error } = await supabase.from('todos').update({ content: newContent }).eq('id', targetId);
    if (error) { Alert.alert("수정 실패", error.message); fetchTodos(selectedDate); }
  };

  const deleteTodo = async (id) => {
    const previousTodos = [...todos];
    setTodos((prev) => prev.filter((todo) => todo.id !== id));
    const { error } = await supabase.from("todos").delete().eq("id", id);
    if (error) { Alert.alert("삭제 실패", error.message); setTodos(previousTodos); }
    else fetchTodoDates();
  };

  const renderTodoItem = ({ item }) => (
    <View style={styles.todoItem}>
      <TouchableOpacity onPress={() => toggleTodo(item.id, item.is_done)} style={styles.todoCheckbox}>
        <Ionicons name={item.is_done ? "checkmark-circle" : "ellipse-outline"} size={24} color={item.is_done ? "#FF6B6B" : "#ccc"} />
      </TouchableOpacity>
      {editingTodoId === item.id ? (
        <TextInput style={[styles.todoText, styles.todoInputEditing]} value={editingText} onChangeText={setEditingText} onBlur={saveEditedTodo} onSubmitEditing={saveEditedTodo} autoFocus={true} />
      ) : (
        <TouchableOpacity style={{ flex: 1 }} onPress={() => startEditing(item.id, item.content)}>
          <Text style={[styles.todoText, item.is_done && styles.todoTextCompleted]}>{item.content}</Text>
        </TouchableOpacity>
      )}
      <TouchableOpacity onPress={() => deleteTodo(item.id)} style={styles.deleteButton}><Ionicons name="trash-outline" size={20} color="#ccc" /></TouchableOpacity>
    </View>
  );

  const getMarkedDates = () => {
    const marks = {};
    const allDates = new Set([...Object.keys(diaryData), ...Object.keys(todoDates)]);
    allDates.forEach(date => {
      const dots = [];
      if (diaryData[date]) dots.push({ key: 'diary', color: '#FF6B6B' });
      if (todoDates[date]) dots.push({ key: 'todo', color: '#4ECDC4' });
      marks[date] = { dots: dots, marked: dots.length > 0, selected: date === selectedDate, selectedColor: '#FF6B6B' };
    });
    if (!marks[selectedDate]) marks[selectedDate] = { selected: true, selectedColor: '#FF6B6B' };
    else { marks[selectedDate].selected = true; marks[selectedDate].selectedColor = '#FF6B6B'; }
    return marks;
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}>
        <Text style={styles.headerTitle}>👶 이찬이 육아일기</Text>
      </View>
      <View style={styles.calendarWrapper}>
        <Calendar current={selectedDate} onDayPress={onDayPress} enableSwipeMonths={true} markingType={'multi-dot'} markedDates={getMarkedDates()} monthFormat={"yyyy년 MM월"} theme={{ todayTextColor: "#FF6B6B", arrowColor: "#FF6B6B", textDayFontWeight: "bold" }} />
      </View>
      <View style={styles.todoContainer}>
        <Text style={styles.todoHeaderTitle}>{parseInt(selectedDate.split("-")[1])}월 {parseInt(selectedDate.split("-")[2])}일 할 일</Text>
        <View style={styles.todoInputContainer}>
          <TextInput style={styles.todoInput} placeholder="새로운 할 일 추가..." value={todoInput} onChangeText={setTodoInput} onSubmitEditing={addTodo} />
          <TouchableOpacity onPress={openCopyModal} style={[styles.addTodoButton, { backgroundColor: '#4ECDC4', marginRight: 10 }]}><Ionicons name="copy-outline" size={20} color="#fff" /></TouchableOpacity>
          <TouchableOpacity onPress={addTodo} style={styles.addTodoButton}><Ionicons name="add" size={24} color="#fff" /></TouchableOpacity>
        </View>
        <FlatList data={todos} renderItem={renderTodoItem} keyExtractor={(item) => item.id.toString()} contentContainerStyle={styles.todoList} showsVerticalScrollIndicator={false} />
      </View>
      <TouchableOpacity style={styles.fab} onPress={() => openModal()}><Ionicons name="pencil" size={28} color="white" /></TouchableOpacity>
      <Modal animationType="fade" transparent={true} visible={copyModalVisible} onRequestClose={() => setCopyModalVisible(false)}>
        <View style={styles.modalOverlay}>
          <View style={styles.copyModalContent}>
            <Text style={styles.copyModalTitle}>어제 할 일 불러오기</Text>
            <ScrollView style={{ maxHeight: 300 }}>
              {yesterdayTodos.map((todo) => (
                <TouchableOpacity key={todo.id} style={styles.copyItem} onPress={() => toggleCopySelection(todo.id)}>
                  <Ionicons name={selectedCopyTodos.includes(todo.id) ? "checkbox" : "square-outline"} size={24} color={selectedCopyTodos.includes(todo.id) ? "#4ECDC4" : "#ccc"} />
                  <Text style={styles.copyItemText}>{todo.content}</Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
            <View style={styles.copyButtonContainer}>
              <TouchableOpacity style={styles.copyCancelButton} onPress={() => setCopyModalVisible(false)}><Text style={styles.copyCancelText}>취소</Text></TouchableOpacity>
              <TouchableOpacity style={styles.copyConfirmButton} onPress={copyTodos}><Text style={styles.copyConfirmText}>{selectedCopyTodos.length}개 가져오기</Text></TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <GestureHandlerRootView style={{ flex: 1 }}>
          <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} style={styles.modalContent}>
            <View style={styles.modalHeader}><Text style={styles.modalTitle}>{selectedDate} 작성</Text><TouchableOpacity onPress={() => setModalVisible(false)}><Ionicons name="close" size={24} color="#333" /></TouchableOpacity></View>
            <ScrollView contentContainerStyle={{ paddingBottom: 20 }}>
              <Text style={styles.sectionTitle}>오늘의 기분</Text>
              <View style={styles.moodContainer}>
                {MOODS.map((m) => (
                  <TouchableOpacity key={m.value} style={[styles.moodItem, selectedMood === m.value && styles.moodItemSelected]} onPress={() => setSelectedMood(m.value)}>
                    <Ionicons name={m.icon} size={28} color={selectedMood === m.value ? "#FF6B6B" : "#888"} style={{ marginBottom: 5 }} />
                    <Text style={[styles.moodLabel, selectedMood === m.value && styles.moodLabelSelected]}>{m.label}</Text>
                  </TouchableOpacity>
                ))}
              </View>
              <Text style={styles.sectionTitle}>사진</Text>
              <Swipeable renderRightActions={selectedImage ? renderRightActions : null}>
                <TouchableOpacity style={styles.imagePicker} onPress={pickImage} activeOpacity={0.9}>
                  {selectedImage ? <Image source={{ uri: selectedImage }} style={styles.pickedImage} /> : <View style={styles.imagePlaceholder}><Ionicons name="camera" size={30} color="#ccc" /><Text style={styles.imagePlaceholderText}>사진 추가</Text></View>}
                </TouchableOpacity>
              </Swipeable>
              <Text style={styles.sectionTitle}>내용</Text>
              <TextInput style={styles.textInput} placeholder="오늘 어떤 일이 있었나요?" multiline value={text} onChangeText={setText} />
              <TouchableOpacity style={styles.saveButton} onPress={saveDiary} disabled={uploading}>{uploading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>저장하기</Text>}</TouchableOpacity>
            </ScrollView>
          </KeyboardAvoidingView>
        </GestureHandlerRootView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#FDFDFD" },
  header: { paddingBottom: 15, paddingHorizontal: 20, backgroundColor: "#fff", borderBottomWidth: 1, borderBottomColor: "#f0f0f0", zIndex: 10 },
  headerTitle: { fontSize: 22, fontWeight: "bold", color: "#333" },
  calendarWrapper: { backgroundColor: "#fff", elevation: 2 },
  todoContainer: { flex: 1, backgroundColor: "#F8F9FA", padding: 20 },
  todoHeaderTitle: { fontSize: 20, fontWeight: "bold", color: "#333", marginBottom: 15 },
  todoInputContainer: { flexDirection: "row", marginBottom: 15 },
  todoInput: { flex: 1, backgroundColor: "#fff", borderRadius: 10, paddingHorizontal: 15, height: 45, fontSize: 16, marginRight: 10, elevation: 1 },
  addTodoButton: { width: 45, height: 45, borderRadius: 10, backgroundColor: "#FF6B6B", justifyContent: "center", alignItems: "center", elevation: 1 },
  todoList: { paddingBottom: 80 },
  todoItem: { flexDirection: "row", alignItems: "center", backgroundColor: "#fff", padding: 15, borderRadius: 10, marginBottom: 10, elevation: 1 },
  todoCheckbox: { marginRight: 10 },
  todoText: { flex: 1, fontSize: 16, color: "#333" },
  todoTextCompleted: { color: "#aaa", textDecorationLine: "line-through" },
  todoInputEditing: { borderBottomWidth: 1, borderBottomColor: '#FF6B6B', paddingVertical: 0 },
  deleteButton: { padding: 5 },
  fab: { position: "absolute", right: 20, bottom: 30, width: 60, height: 60, borderRadius: 30, backgroundColor: "#FF6B6B", justifyContent: "center", alignItems: "center", elevation: 5, zIndex: 20 },
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.5)', justifyContent: 'center', alignItems: 'center' },
  copyModalContent: { width: '85%', backgroundColor: '#fff', borderRadius: 15, padding: 20, elevation: 5 },
  copyModalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, textAlign: 'center' },
  copyItem: { flexDirection: 'row', alignItems: 'center', paddingVertical: 10, borderBottomWidth: 1, borderBottomColor: '#eee' },
  copyItemText: { marginLeft: 10, fontSize: 16, color: '#333' },
  copyButtonContainer: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 20 },
  copyCancelButton: { padding: 10, borderRadius: 8, backgroundColor: '#eee', width: '45%', alignItems: 'center' },
  copyCancelText: { color: '#666', fontWeight: 'bold' },
  copyConfirmButton: { padding: 10, borderRadius: 8, backgroundColor: '#4ECDC4', width: '45%', alignItems: 'center' },
  copyConfirmText: { color: '#fff', fontWeight: 'bold' },
  modalContent: { flex: 1, marginTop: 60, backgroundColor: "#fff", borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, elevation: 20, shadowColor: "#000", shadowOffset: { width: 0, height: -2 }, shadowOpacity: 0.1, shadowRadius: 10 },
  modalHeader: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20, alignItems: "center" },
  modalTitle: { fontSize: 20, fontWeight: "bold" },
  sectionTitle: { fontSize: 16, fontWeight: "bold", marginBottom: 10, color: "#555", marginTop: 10 },
  moodContainer: { flexDirection: "row", justifyContent: "space-between", marginBottom: 20 },
  moodItem: { alignItems: "center", padding: 10, borderRadius: 15, borderWidth: 1, borderColor: "#eee", width: "23%" },
  moodItemSelected: { borderColor: "#FF6B6B", backgroundColor: "#FFF0F0" },
  moodIcon: { fontSize: 28, marginBottom: 5 },
  moodLabel: { fontSize: 12, color: "#888" },
  moodLabelSelected: { color: "#FF6B6B", fontWeight: "bold" },
  imagePicker: { alignItems: "center", marginBottom: 20 },
  pickedImage: { width: "100%", height: 200, borderRadius: 10 },
  imagePlaceholder: { width: "100%", height: 150, backgroundColor: "#f9f9f9", borderRadius: 10, justifyContent: "center", alignItems: 'center', borderWidth: 1, borderColor: "#eee", borderStyle: "dashed" },
  imagePlaceholderText: { color: "#999", marginTop: 5 },
  textInput: { backgroundColor: "#F9F9F9", borderRadius: 10, padding: 15, fontSize: 16, textAlignVertical: "top", height: 200, marginBottom: 20 },
  saveButton: { backgroundColor: "#FF6B6B", padding: 15, borderRadius: 10, alignItems: "center" },
  saveButtonText: { color: "#fff", fontWeight: "bold", fontSize: 18 },
  deleteAction: { backgroundColor: '#ff4444', justifyContent: 'center', alignItems: 'center', width: 80, height: 200, marginBottom: 20, borderRadius: 10 },
  deleteActionText: { color: '#fff', fontWeight: 'bold', marginTop: 5 },
});