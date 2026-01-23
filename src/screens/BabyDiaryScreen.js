import React, { useState, useEffect } from 'react';
import {
  StyleSheet, Text, View, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, TouchableWithoutFeedback,
  Keyboard, Modal, ScrollView, Alert, Image, ActivityIndicator
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Calendar, LocaleConfig } from 'react-native-calendars';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker'; // 앨범 접근용
import { supabase } from '../lib/supabase';

LocaleConfig.locales['kr'] = {
  monthNames: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  monthNamesShort: ['1월', '2월', '3월', '4월', '5월', '6월', '7월', '8월', '9월', '10월', '11월', '12월'],
  dayNames: ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'],
  dayNamesShort: ['일', '월', '화', '수', '목', '금', '토'],
  today: '오늘',
};
LocaleConfig.defaultLocale = 'kr';

export default function BabyDiaryScreen() {
  const insets = useSafeAreaInsets();
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
  const [text, setText] = useState('');
  const [selectedImage, setSelectedImage] = useState(null); // 선택한 이미지 URI
  const [diaryData, setDiaryData] = useState({});
  const [modalVisible, setModalVisible] = useState(false);
  const [uploading, setUploading] = useState(false); // 업로드 로딩 상태

  useEffect(() => {
    fetchDiary();
  }, []);

  const fetchDiary = async () => {
    const { data, error } = await supabase.from('baby_diary').select('*');
    if (error) console.error(error);
    const formattedData = {};
    if (data) {
      data.forEach(row => {
        formattedData[row.date] = { content: row.content, image_url: row.image_url };
      });
    }
    setDiaryData(formattedData);
  };

  const onDayPress = (day) => {
    setSelectedDate(day.dateString);
  };

  const openModal = () => {
    const data = diaryData[selectedDate];
    setText(data ? data.content : '');
    setSelectedImage(data ? data.image_url : null);
    setModalVisible(true);
  };

  // 1. 앨범에서 사진 고르기
  const pickImage = async () => {
    let result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      allowsEditing: true, // 크롭 기능 활성화
      aspect: [4, 3],
      quality: 0.5, // 용량 최적화 (0~1)
    });

    if (!result.canceled) {
      setSelectedImage(result.assets[0].uri);
    }
  };

  // 2. 이미지를 Supabase Storage에 업로드하는 함수
  const uploadImage = async (uri) => {
    if (!uri || uri.startsWith('http')) return uri; // 이미 URL이면 업로드 안 함

    try {
      const response = await fetch(uri);
      const blob = await response.blob(); // 이미지 데이터를 blob으로 변환
      const arrayBuffer = await new Response(blob).arrayBuffer();
      
      const fileExt = uri.split('.').pop();
      const fileName = `${Date.now()}.${fileExt}`;
      const filePath = `${fileName}`;

      // Storage에 업로드
      const { error } = await supabase.storage.from('images').upload(filePath, arrayBuffer, {
        contentType: `image/${fileExt}`,
      });

      if (error) throw error;

      // 공개 URL 가져오기
      const { data } = supabase.storage.from('images').getPublicUrl(filePath);
      return data.publicUrl;

    } catch (e) {
      Alert.alert("업로드 실패", e.message);
      return null;
    }
  };

  // 3. 저장 (이미지 업로드 -> DB 저장)
  const saveDiary = async () => {
    if (!selectedDate) return;
    setUploading(true);

    let imageUrl = selectedImage;
    // 새 이미지가 선택됐다면 업로드 수행
    if (selectedImage && !selectedImage.startsWith('http')) {
      imageUrl = await uploadImage(selectedImage);
    }

    // UI 선 업데이트
    const newData = { ...diaryData, [selectedDate]: { content: text, image_url: imageUrl } };
    setDiaryData(newData);
    
    // DB 저장
    const { error } = await supabase
      .from('baby_diary')
      .upsert([
        { date: selectedDate, content: text, image_url: imageUrl }
      ], { onConflict: 'date' });

    setUploading(false);
    setModalVisible(false);
    
    if (error) Alert.alert("저장 실패", error.message);
  };

  return (
    <View style={styles.container}>
      <View style={[styles.header, { paddingTop: insets.top + 10 }]}><Text style={styles.headerTitle}>👶 이찬이 육아일기</Text></View>
      
      {/* 달력 영역 */}
      <View style={styles.calendarWrapper}>
        <Calendar
          onDayPress={onDayPress}
          markedDates={{
            [selectedDate]: { selected: true, selectedColor: '#FF6B6B' },
            ...Object.keys(diaryData).reduce((acc, date) => {
              if (diaryData[date]) acc[date] = { marked: true, dotColor: '#FF6B6B', selected: date === selectedDate, selectedColor: '#FF6B6B' };
              return acc;
            }, {})
          }}
          theme={{ todayTextColor: '#FF6B6B', arrowColor: '#FF6B6B', textDayFontWeight: 'bold' }}
        />
      </View>

      {/* 미리보기 영역 */}
      <View style={styles.previewContainer}>
        <View style={styles.previewHeader}>
          <Text style={styles.previewDate}>{selectedDate} 기록</Text>
          <TouchableOpacity onPress={openModal}><Text style={styles.editLink}>기록하기</Text></TouchableOpacity>
        </View>
        <ScrollView style={styles.previewContent}>
          {diaryData[selectedDate] ? (
            <View>
              {diaryData[selectedDate].image_url && (
                <Image source={{ uri: diaryData[selectedDate].image_url }} style={styles.previewImage} />
              )}
              <Text style={styles.diaryText}>{diaryData[selectedDate].content}</Text>
            </View>
          ) : (
            <Text style={styles.emptyText}>기록이 없어요.</Text>
          )}
        </ScrollView>
      </View>

      <TouchableOpacity style={styles.fab} onPress={openModal}><Ionicons name="pencil" size={28} color="white" /></TouchableOpacity>

      {/* 모달 */}
      <Modal animationType="slide" transparent={true} visible={modalVisible} onRequestClose={() => setModalVisible(false)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={styles.modalContent}>
          
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>{selectedDate} 작성</Text>
            <TouchableOpacity onPress={() => setModalVisible(false)}><Ionicons name="close" size={24} color="#333" /></TouchableOpacity>
          </View>

          {/* 사진 첨부 영역 */}
          <TouchableOpacity style={styles.imagePicker} onPress={pickImage}>
            {selectedImage ? (
              <Image source={{ uri: selectedImage }} style={styles.pickedImage} />
            ) : (
              <View style={styles.imagePlaceholder}>
                <Ionicons name="camera" size={30} color="#ccc" />
                <Text style={styles.imagePlaceholderText}>사진 추가</Text>
              </View>
            )}
          </TouchableOpacity>

          <TextInput
            style={styles.textInput}
            placeholder="내용을 입력하세요..."
            multiline
            value={text}
            onChangeText={setText}
          />

          <TouchableOpacity style={styles.saveButton} onPress={saveDiary} disabled={uploading}>
            {uploading ? <ActivityIndicator color="#fff" /> : <Text style={styles.saveButtonText}>저장</Text>}
          </TouchableOpacity>
        
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#FDFDFD' },
  header: { paddingBottom: 15, paddingHorizontal: 20, backgroundColor: '#fff', borderBottomWidth: 1, borderBottomColor: '#f0f0f0' },
  headerTitle: { fontSize: 22, fontWeight: 'bold', color: '#333' },
  calendarWrapper: { backgroundColor: '#fff', paddingBottom: 10, elevation: 3 },
  previewContainer: { flex: 1, padding: 25 },
  previewHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 15 },
  previewDate: { fontSize: 18, fontWeight: 'bold' },
  editLink: { color: '#FF6B6B', fontWeight: 'bold' },
  previewContent: { flex: 1 },
  previewImage: { width: '100%', height: 200, borderRadius: 10, marginBottom: 15 },
  diaryText: { fontSize: 16, lineHeight: 24 },
  emptyText: { color: '#999', textAlign: 'center', marginTop: 50 },
  fab: { position: 'absolute', right: 20, bottom: 30, width: 60, height: 60, borderRadius: 30, backgroundColor: '#FF6B6B', justifyContent: 'center', alignItems: 'center', elevation: 5 },
  modalContent: { flex: 1, marginTop: 100, backgroundColor: '#fff', borderTopLeftRadius: 20, borderTopRightRadius: 20, padding: 20, elevation: 20 },
  modalHeader: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 20 },
  modalTitle: { fontSize: 20, fontWeight: 'bold' },
  imagePicker: { alignItems: 'center', marginBottom: 20 },
  pickedImage: { width: '100%', height: 200, borderRadius: 10 },
  imagePlaceholder: { width: '100%', height: 150, backgroundColor: '#f0f0f0', borderRadius: 10, justifyContent: 'center', alignItems: 'center' },
  imagePlaceholderText: { color: '#999', marginTop: 5 },
  textInput: { flex: 1, backgroundColor: '#F7F7F7', borderRadius: 10, padding: 15, fontSize: 16, textAlignVertical: 'top', marginBottom: 20 },
  saveButton: { backgroundColor: '#FF6B6B', padding: 15, borderRadius: 10, alignItems: 'center' },
  saveButtonText: { color: '#fff', fontWeight: 'bold', fontSize: 18 },
});