import React from 'react';
// ▼ 1. SafeAreaProvider 추가 (react-native-safe-area-context에서 가져옴)
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { Ionicons } from '@expo/vector-icons';
import { StatusBar } from 'expo-status-bar';
import { registerRootComponent } from 'expo'; 

import BabyDiaryScreen from './src/screens/BabyDiaryScreen';
import MealScreen from './src/screens/MealScreen';
import HotDealScreen from './src/screens/HotDealScreen';

const Tab = createBottomTabNavigator();

function App() {
  return (
    // ▼ 2. 전체를 SafeAreaProvider로 감싸기 (이게 노치/홈바 계산을 대신 해줍니다)
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: false,
            tabBarIcon: ({ focused, color, size }) => {
              let iconName;
              if (route.name === '육아일기') iconName = focused ? 'calendar' : 'calendar-outline';
              else if (route.name === '식단') iconName = focused ? 'restaurant' : 'restaurant-outline';
              else if (route.name === '핫딜') iconName = focused ? 'flame' : 'flame-outline';
              return <Ionicons name={iconName} size={size} color={color} />;
            },
            tabBarActiveTintColor: '#FF6B6B',
            tabBarInactiveTintColor: 'gray',
            tabBarStyle: { paddingBottom: 5, height: 60 },
          })}
        >
          <Tab.Screen name="육아일기" component={BabyDiaryScreen} />
          <Tab.Screen name="식단" component={MealScreen} />
          <Tab.Screen name="핫딜" component={HotDealScreen} />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}

export default registerRootComponent(App);