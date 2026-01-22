import { Stack } from 'expo-router';

export default function RootLayout() {
  return (
    <Stack>
      {/* 1. (tabs) 폴더를 메인 화면으로 씁니다. (상단 헤더 숨김) */}
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      
      {/* 2. 혹시 모를 에러 방지용 (필요 없는 건 숨김 처리) */}
      <Stack.Screen name="modal" options={{ presentation: 'modal' }} />
    </Stack>
  );
}