import React, { useState } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { Audio } from 'expo-av';
import Constants from 'expo-constants';

export default function TextToSpeechScreen() {
  const [text, setText] = useState('Merhaba! Bu bir test metnidir.');
  const [isLoading, setIsLoading] = useState(false);
  const [sound, setSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);

  // .env dosyasından API key'i al
  const apiKey = Constants.expoConfig?.extra?.EXPO_PUBLIC_ELEVENLABS_API_KEY ||
                Constants.manifest?.extra?.EXPO_PUBLIC_ELEVENLABS_API_KEY ||
                process.env.EXPO_PUBLIC_ELEVENLABS_API_KEY;

  // Ses ayarları
  const VOICE_ID = "JBFqnCBsd6RMkjVDRZzb"; // George ses ID'si
  const MODEL_ID = "eleven_multilingual_v2"; // Türkçe destekli model
  const OUTPUT_FORMAT = "mp3_44100_128";

  const generateSpeech = async () => {
    if (!text.trim()) {
      Alert.alert('Hata', 'Lütfen metni girin.');
      return;
    }

    if (!apiKey) {
      Alert.alert('Hata', 'API key bulunamadı. .env dosyasını kontrol edin.');
      return;
    }

    try {
      setIsLoading(true);
      console.log('Metin ses sentezine gönderiliyor:', text);

      const response = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + VOICE_ID, {
        method: 'POST',
        headers: {
          'Accept': 'audio/mpeg',
          'Content-Type': 'application/json',
          'xi-api-key': apiKey.trim(),
        },
        body: JSON.stringify({
          text: text,
          model_id: MODEL_ID,
          voice_settings: {
            stability: 0.5,
            similarity_boost: 0.5,
            style: 0.0,
            use_speaker_boost: true
          }
        }),
      });

      console.log('API Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`API Hatası (${response.status}): ${errorText}`);
      }

      // Ses dosyasını blob olarak al
      const audioBlob = await response.blob();
      console.log('Ses dosyası alındı, boyut:', audioBlob.size);

      // Blob'u base64'e çevir
      const reader = new FileReader();
      reader.onloadend = async () => {
        const base64data = reader.result;
        await playAudio(base64data);
      };
      reader.readAsDataURL(audioBlob);

    } catch (error) {
      console.error('TTS error:', error);
      Alert.alert('Hata', 'Ses oluşturulurken hata oluştu: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const playAudio = async (audioData) => {
    try {
      // Önceki sesi durdur
      if (sound) {
        await sound.unloadAsync();
      }

      // Yeni ses yükle ve çal
      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioData },
        { shouldPlay: true }
      );

      setSound(newSound);
      setIsPlaying(true);

      // Ses bittiğinde durumu güncelle
      newSound.setOnPlaybackStatusUpdate((status) => {
        if (status.didJustFinish) {
          setIsPlaying(false);
        }
      });

    } catch (error) {
      console.error('Ses çalma hatası:', error);
      Alert.alert('Hata', 'Ses çalınırken hata oluştu: ' + error.message);
    }
  };

  const stopAudio = async () => {
    try {
      if (sound) {
        await sound.stopAsync();
        setIsPlaying(false);
      }
    } catch (error) {
      console.error('Ses durdurma hatası:', error);
    }
  };

  // Component unmount olduğunda sesi temizle
  React.useEffect(() => {
    return () => {
      if (sound) {
        sound.unloadAsync();
      }
    };
  }, [sound]);

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>🔊 Metin → Ses Çevirici</Text>
        <Text style={styles.subtitle}>ElevenLabs AI ile Türkçe destekli ses sentezi</Text>

        <View style={styles.inputContainer}>
          <Text style={styles.label}>Metni Girin:</Text>
          <TextInput
            style={styles.textInput}
            value={text}
            onChangeText={setText}
            placeholder="Çevrilecek metni buraya yazın..."
            multiline
            numberOfLines={6}
            textAlignVertical="top"
          />
          <Text style={styles.charCount}>{text.length} karakter</Text>
        </View>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, styles.generateButton]}
            onPress={generateSpeech}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isLoading ? '🔄 Oluşturuluyor...' : '🎤 Ses Oluştur'}
            </Text>
          </TouchableOpacity>

          {sound && (
            <TouchableOpacity
              style={[styles.button, isPlaying ? styles.stopButton : styles.playButton]}
              onPress={isPlaying ? stopAudio : () => sound.replayAsync()}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>
                {isPlaying ? '⏹️ Durdur' : '▶️ Çal'}
              </Text>
            </TouchableOpacity>
          )}
        </View>

        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1e3a8a" />
            <Text style={styles.loadingText}>Ses oluşturuluyor...</Text>
          </View>
        )}

        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>ℹ️ Bilgi:</Text>
          <Text style={styles.infoText}>• Model: {MODEL_ID}</Text>
          <Text style={styles.infoText}>• Ses: George (Türkçe destekli)</Text>
          <Text style={styles.infoText}>• Format: MP3 44.1kHz</Text>
          <Text style={styles.infoText}>• Maksimum: 2500 karakter</Text>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#1e3a8a', // Lacivert arka plan
  },
  content: {
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 10,
    color: '#fbbf24', // Sarı başlık
  },
  subtitle: {
    fontSize: 16,
    textAlign: 'center',
    marginBottom: 30,
    color: '#e0e7ff', // Açık lacivert alt başlık
    fontStyle: 'italic',
  },
  inputContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#fbbf24', // Sarı etiket
  },
  textInput: {
    borderWidth: 2,
    borderColor: '#fbbf24', // Sarı kenarlık
    borderRadius: 12,
    padding: 15,
    fontSize: 16,
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    minHeight: 120,
    color: '#1e3a8a', // Lacivert metin
  },
  charCount: {
    textAlign: 'right',
    marginTop: 5,
    color: '#e0e7ff', // Açık lacivert karakter sayısı
    fontSize: 12,
  },
  buttonContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 20,
  },
  button: {
    flex: 1,
    padding: 15,
    borderRadius: 12,
    alignItems: 'center',
    marginHorizontal: 5,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 2,
    },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  generateButton: {
    backgroundColor: '#fbbf24', // Sarı oluştur butonu
  },
  playButton: {
    backgroundColor: '#1e3a8a', // Lacivert çal butonu
    borderWidth: 2,
    borderColor: '#fbbf24',
  },
  stopButton: {
    backgroundColor: '#dc2626', // Kırmızı durdur butonu
  },
  buttonText: {
    color: '#fff',
    fontSize: 16,
    fontWeight: '600',
  },
  loadingContainer: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    borderRadius: 12,
    marginVertical: 10,
  },
  loadingText: {
    marginTop: 10,
    fontSize: 16,
    color: '#1e3a8a', // Lacivert metin
    fontWeight: '500',
  },
  infoContainer: {
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    padding: 15,
    borderRadius: 12,
    marginTop: 20,
    borderWidth: 2,
    borderColor: '#fbbf24',
  },
  infoTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#1e3a8a', // Lacivert başlık
  },
  infoText: {
    fontSize: 14,
    color: '#374151', // Koyu gri metin
    marginBottom: 5,
  },
});
