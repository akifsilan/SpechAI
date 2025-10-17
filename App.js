import { StatusBar } from 'expo-status-bar';
import { StyleSheet } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import HomeScreen from './src/screens/HomeScreen';
import SpeechToTextScreen from './src/screens/SpeechToTextScreen';
import TextToSpeechScreen from './src/screens/TextToSpeechScreen';
import SpeechToSpeechScreen from './src/screens/SpeechToSpeechScreen';

const Stack = createNativeStackNavigator();
export default function App() {
  return (
    <NavigationContainer>
      <Stack.Navigator 
        initialRouteName="Home"
        screenOptions={{
          headerStyle: {
            backgroundColor: '#1e3a8a', // Lacivert arka plan
          },
          headerTintColor: '#fbbf24', // Sarı metin rengi
          headerTitleStyle: {
            fontWeight: 'bold',
            fontSize: 18,
          },
        }}
      >
        <Stack.Screen 
          name="Anasayfa" 
          component={HomeScreen}
          options={{
            title: '🐦 SpechAI',
          }}
        />
        <Stack.Screen 
          name="Ses-Metin Çevirici" 
          component={SpeechToTextScreen}
          options={{
            title: '🎤 Ses → Metin',
          }}
        />
        <Stack.Screen 
          name="Metin-Ses Çevirici" 
          component={TextToSpeechScreen}
          options={{
            title: '🔊 Metin → Ses',
          }}
        />
        <Stack.Screen 
          name="Ses-Ses Çevirici" 
          component={SpeechToSpeechScreen}
          options={{
            title: '🔄 Ses → Ses',
          }}
        />
      </Stack.Navigator>
    </NavigationContainer>
  );
}

const styles = StyleSheet.create({});
