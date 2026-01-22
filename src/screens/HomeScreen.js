// src/screens/HomeScreen.js
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

// 함수형 컴포넌트 (요즘은 Class 대신 함수형을 씁니다)
export default function HomeScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>👶 우리 가족 육아일기</Text>
      <Text style={styles.subtitle}>오늘 이찬이는 무엇을 했을까요?</Text>
    </View>
  );
}

// 스타일 시트 (CSS랑 비슷한데 약간 다릅니다)
const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#fff', // 흰색 배경
    alignItems: 'center', // 가로 중앙 정렬
    justifyContent: 'center', // 세로 중앙 정렬
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
  },
});