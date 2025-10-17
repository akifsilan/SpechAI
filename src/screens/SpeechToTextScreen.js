import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Alert,
  ScrollView,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import * as FileSystem from 'expo-file-system';
import Constants from 'expo-constants';

export default function SpeechToTextScreen() {
  const [isRecording, setIsRecording] = useState(false);
  const [recording, setRecording] = useState(null);
  const [transcription, setTranscription] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [recordingUri, setRecordingUri] = useState(null);

  // .env dosyasından API key'i al
  const apiKey = Constants.expoConfig?.extra?.EXPO_PUBLIC_ELEVENLABS_API_KEY ||
                Constants.manifest?.extra?.EXPO_PUBLIC_ELEVENLABS_API_KEY ||
                process.env.EXPO_PUBLIC_ELEVENLABS_API_KEY;



  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => {
          // Ignore errors during cleanup
        });
      }
    };
  }, [recording]);

  const requestPermissions = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      console.log('Mikrofon izin durumu:', status);

      if (status !== 'granted') {
        Alert.alert(
          'Mikrofon İzni Gerekli',
          'Ses kaydı yapabilmek için mikrofon izni vermeniz gerekiyor. Lütfen ayarlardan izin verin.',
          [
            { text: 'Tamam', style: 'default' }
          ]
        );
        return false;
      }

      console.log('Mikrofon izni verildi');
      return true;
    } catch (error) {
      console.error('İzin hatası:', error);
      Alert.alert('Hata', 'İzin alınırken hata oluştu: ' + error.message);
      return false;
    }
  };

  const startRecording = async () => {
    try {
      if (!apiKey || !apiKey.trim()) {
        Alert.alert('Hata', 'ElevenLabs API anahtarı bulunamadı! Lütfen .env dosyasında EXPO_PUBLIC_ELEVENLABS_API_KEY değişkenini ayarlayın.');
        return;
      }

      const hasPermission = await requestPermissions();
      if (!hasPermission) return;

      await Audio.setAudioModeAsync({
        allowsRecordingIOS: true,
        playsInSilentModeIOS: true,
        shouldDuckAndroid: true,
        playThroughEarpieceAndroid: false,
        staysActiveInBackground: false,
      });

      const recordingOptions = {
        android: {
          extension: '.m4a',
          outputFormat: Audio.RECORDING_OPTION_ANDROID_OUTPUT_FORMAT_MPEG_4,
          audioEncoder: Audio.RECORDING_OPTION_ANDROID_AUDIO_ENCODER_AAC,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
        ios: {
          extension: '.m4a',
          outputFormat: Audio.RECORDING_OPTION_IOS_OUTPUT_FORMAT_MPEG4AAC,
          audioQuality: Audio.RECORDING_OPTION_IOS_AUDIO_QUALITY_HIGH,
          sampleRate: 44100,
          numberOfChannels: 2,
          bitRate: 128000,
        },
      };

      const { recording: newRecording } = await Audio.Recording.createAsync(
        recordingOptions
      );

      setRecording(newRecording);
      setIsRecording(true);
      setTranscription('');
    } catch (error) {
      Alert.alert('Hata', 'Kayıt başlatılırken hata oluştu: ' + error.message);
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;

      setIsRecording(false);

      // Önce URI'yi al, sonra unload et
      const uri = recording.getURI();
      await recording.stopAndUnloadAsync();
      setRecording(null);
      setRecordingUri(uri);

      if (uri) {
        await transcribeAudio(uri);
      }
    } catch (error) {
      Alert.alert('Hata', 'Kayıt durdurulurken hata oluştu: ' + error.message);
      setIsRecording(false);
      setRecording(null);
    }
  };

  const pickAudioFile = async () => {
    try {
      if (!apiKey || !apiKey.trim()) {
        Alert.alert('Hata', 'ElevenLabs API anahtarı bulunamadı! Lütfen .env dosyasında EXPO_PUBLIC_ELEVENLABS_API_KEY değişkenini ayarlayın.');
        return;
      }

      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        await transcribeAudio(file.uri);
      }
    } catch (error) {
      Alert.alert('Hata', 'Dosya seçilirken hata oluştu: ' + error.message);
    }
  };

  const transcribeAudio = async (audioUri) => {
    try {
      setIsLoading(true);
      setTranscription('');

      console.log('Transcribing audio from:', audioUri);

      // FormData oluştur
      const formData = new FormData();

      // Dosya uzantısını kontrol et
      const fileExtension = audioUri.split('.').pop().toLowerCase();
      const mimeType = fileExtension === 'wav' ? 'audio/wav' :
                      fileExtension === 'm4a' ? 'audio/m4a' : 'audio/mpeg';

      // Platform'a göre dosya ekleme
      if (Platform.OS === 'web') {
        // Web için blob kullan
        const response = await fetch(audioUri);
        const blob = await response.blob();
        formData.append('file', blob, `audio.${fileExtension}`);
      } else {
        // Mobile için URI kullan
        formData.append('file', {
          uri: audioUri,
          type: mimeType,
          name: `audio.${fileExtension}`,
        });
      }

      // ElevenLabs API için gerekli parametreler
      formData.append('model_id', 'scribe_v1');
      formData.append('language', 'tr'); // Türkçe dil kodu

      console.log('Sending request to ElevenLabs API...');

      const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
        method: 'POST',
        headers: {
          'xi-api-key': apiKey.trim(),
          'Accept': 'application/json',
        },
        body: formData,
      });

      console.log('Response status:', response.status);

      if (!response.ok) {
        const errorText = await response.text();
        console.error('API Error:', errorText);
        throw new Error(`API Hatası (${response.status}): ${errorText}`);
      }

      const result = await response.json();
      console.log('API Response:', result);

      if (result.text) {
        setTranscription(result.text);
      } else if (result.transcript) {
        setTranscription(result.transcript);
      } else if (result.transcription) {
        setTranscription(result.transcription);
      } else {
        console.log('Unexpected response format:', result);
        setTranscription('Ses başarıyla işlendi ancak metin çıkarılamadı. API yanıtı: ' + JSON.stringify(result, null, 2));
      }
    } catch (error) {
      console.error('Transcription error:', error);
      Alert.alert('Hata', 'Ses çevrilirken hata oluştu: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>🎙️ Ses-Metin Çevirici</Text>
        <Text style={styles.subtitle}>ElevenLabs AI ile Türkçe destekli çeviri</Text>

        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[
              styles.button,
              styles.recordButton,
              isRecording && styles.recordingButton,
            ]}
            onPress={isRecording ? stopRecording : startRecording}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>
              {isRecording ? '⏹️ Kaydı Durdur' : '🎤 Kayıt Başlat'}
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.fileButton]}
            onPress={pickAudioFile}
            disabled={isLoading}
          >
            <Text style={styles.buttonText}>📁 Dosya Seç</Text>
          </TouchableOpacity>
        </View>

        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1e3a8a" />
            <Text style={styles.loadingText}>Ses çevriliyor...</Text>
          </View>
        )}

        {transcription ? (
          <View style={styles.resultContainer}>
            <Text style={styles.resultTitle}>📝 Çeviri Sonucu:</Text>
            <ScrollView style={styles.transcriptionContainer}>
              <Text style={styles.transcriptionText}>{transcription}</Text>
            </ScrollView>
          </View>
        ) : null}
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
  recordButton: {
    backgroundColor: '#fbbf24', // Sarı kayıt butonu
  },
  recordingButton: {
    backgroundColor: '#dc2626', // Kırmızı durdurma butonu
  },
  fileButton: {
    backgroundColor: '#1e3a8a', // Lacivert dosya butonu
    borderWidth: 2,
    borderColor: '#fbbf24',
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
  resultContainer: {
    marginTop: 20,
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    borderRadius: 12,
    padding: 15,
    borderWidth: 2,
    borderColor: '#fbbf24',
  },
  resultTitle: {
    fontSize: 18,
    fontWeight: '600',
    marginBottom: 10,
    color: '#1e3a8a', // Lacivert başlık
  },
  transcriptionContainer: {
    backgroundColor: '#ffffff',
    borderRadius: 8,
    borderWidth: 2,
    borderColor: '#1e3a8a',
    maxHeight: 300,
  },
  transcriptionText: {
    padding: 15,
    fontSize: 16,
    lineHeight: 24,
    color: '#1e3a8a', // Lacivert metin
  },
});
