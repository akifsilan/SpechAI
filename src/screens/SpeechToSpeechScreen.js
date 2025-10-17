import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  ScrollView,
  Alert,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { Audio } from 'expo-av';
import * as DocumentPicker from 'expo-document-picker';
import Constants from 'expo-constants';

export default function SpeechToSpeechScreen() {
  const [recording, setRecording] = useState(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingUri, setRecordingUri] = useState(null);
  const [isLoading, setIsLoading] = useState(false);
  const [transcription, setTranscription] = useState('');
  const [outputSound, setOutputSound] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [selectedVoice, setSelectedVoice] = useState('JBFqnCBsd6RMkjVDRZzb'); // George

  // .env dosyasından API key'i al
  const apiKey = Constants.expoConfig?.extra?.EXPO_PUBLIC_ELEVENLABS_API_KEY ||
                Constants.manifest?.extra?.EXPO_PUBLIC_ELEVENLABS_API_KEY ||
                process.env.EXPO_PUBLIC_ELEVENLABS_API_KEY;

  // Ses seçenekleri
  const voices = [
    { id: 'JBFqnCBsd6RMkjVDRZzb', name: 'George', description: 'Erkek, İngilizce/Türkçe' },
    { id: 'EXAVITQu4vr4xnSDxMaL', name: 'Sarah', description: 'Kadın, Çok dilli' },
    { id: 'VR6AewLTigWG4xSOukaG', name: 'Arnold', description: 'Erkek, Güçlü ses' },
    { id: 'pNInz6obpgDQGcFmaJgB', name: 'Adam', description: 'Erkek, Doğal' },
  ];

  // Cleanup
  useEffect(() => {
    return () => {
      if (recording) {
        recording.stopAndUnloadAsync().catch(() => {});
      }
      if (outputSound) {
        outputSound.unloadAsync().catch(() => {});
      }
    };
  }, [recording, outputSound]);

  const requestPermissions = async () => {
    try {
      const { status } = await Audio.requestPermissionsAsync();
      console.log('Mikrofon izin durumu:', status);
      
      if (status !== 'granted') {
        Alert.alert(
          'Mikrofon İzni Gerekli', 
          'Ses kaydı yapabilmek için mikrofon izni vermeniz gerekiyor.',
          [{ text: 'Tamam', style: 'default' }]
        );
        return false;
      }
      
      return true;
    } catch (error) {
      console.error('İzin hatası:', error);
      Alert.alert('Hata', 'İzin alınırken hata oluştu: ' + error.message);
      return false;
    }
  };

  const startRecording = async () => {
    try {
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

      console.log('Kayıt başlatılıyor...');
      const { recording: newRecording } = await Audio.Recording.createAsync(recordingOptions);
      setRecording(newRecording);
      setIsRecording(true);
      setRecordingUri(null);
      setTranscription('');

    } catch (error) {
      console.error('Kayıt başlatma hatası:', error);
      Alert.alert('Hata', 'Kayıt başlatılırken hata oluştu: ' + error.message);
    }
  };

  const stopRecording = async () => {
    try {
      if (!recording) return;
      setIsRecording(false);
      
      const uri = recording.getURI();
      await recording.stopAndUnloadAsync();
      setRecording(null);
      setRecordingUri(uri);

      if (uri) {
        await processSpeechToSpeech(uri);
      }
    } catch (error) {
      console.error('Kayıt durdurma hatası:', error);
      Alert.alert('Hata', 'Kayıt durdurulurken hata oluştu: ' + error.message);
      setIsRecording(false);
      setRecording(null);
    }
  };

  const pickAudioFile = async () => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'audio/*',
        copyToCacheDirectory: true,
      });

      if (!result.canceled && result.assets && result.assets.length > 0) {
        const file = result.assets[0];
        console.log('Seçilen dosya:', file);
        setRecordingUri(file.uri);
        await processSpeechToSpeech(file.uri);
      }
    } catch (error) {
      console.error('Dosya seçme hatası:', error);
      Alert.alert('Hata', 'Dosya seçilirken hata oluştu: ' + error.message);
    }
  };

  const processSpeechToSpeech = async (audioUri) => {
    if (!apiKey) {
      Alert.alert('Hata', 'API key bulunamadı. .env dosyasını kontrol edin.');
      return;
    }

    try {
      setIsLoading(true);
      setTranscription('');

      // 1. Adım: Speech-to-Text
      console.log('1. Adım: Ses metne çevriliyor...');
      const transcribedText = await speechToText(audioUri);
      
      if (!transcribedText) {
        throw new Error('Ses metne çevrilemedi');
      }

      setTranscription(transcribedText);

      // 2. Adım: Text-to-Speech (farklı sesle)
      console.log('2. Adım: Metin yeni sesle oluşturuluyor...');
      await textToSpeech(transcribedText);

    } catch (error) {
      console.error('Speech-to-Speech hatası:', error);
      Alert.alert('Hata', 'İşlem sırasında hata oluştu: ' + error.message);
    } finally {
      setIsLoading(false);
    }
  };

  const speechToText = async (audioUri) => {
    const formData = new FormData();
    
    const fileExtension = audioUri.split('.').pop().toLowerCase();
    const mimeType = fileExtension === 'wav' ? 'audio/wav' :
                    fileExtension === 'm4a' ? 'audio/m4a' : 'audio/mpeg';
    
    if (Platform.OS === 'web') {
      const response = await fetch(audioUri);
      const blob = await response.blob();
      formData.append('file', blob, `audio.${fileExtension}`);
    } else {
      formData.append('file', {
        uri: audioUri,
        type: mimeType,
        name: `audio.${fileExtension}`,
      });
    }

    formData.append('model_id', 'scribe_v1');
    formData.append('language', 'tr');

    const response = await fetch('https://api.elevenlabs.io/v1/speech-to-text', {
      method: 'POST',
      headers: {
        'xi-api-key': apiKey.trim(),
        'Accept': 'application/json',
      },
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Speech-to-Text API Hatası (${response.status}): ${errorText}`);
    }

    const result = await response.json();
    return result.text || result.transcript || result.transcription;
  };

  const textToSpeech = async (text) => {
    const response = await fetch('https://api.elevenlabs.io/v1/text-to-speech/' + selectedVoice, {
      method: 'POST',
      headers: {
        'Accept': 'audio/mpeg',
        'Content-Type': 'application/json',
        'xi-api-key': apiKey.trim(),
      },
      body: JSON.stringify({
        text: text,
        model_id: 'eleven_multilingual_v2',
        voice_settings: {
          stability: 0.5,
          similarity_boost: 0.5,
          style: 0.0,
          use_speaker_boost: true
        }
      }),
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`Text-to-Speech API Hatası (${response.status}): ${errorText}`);
    }

    const audioBlob = await response.blob();
    const reader = new FileReader();
    reader.onloadend = async () => {
      const base64data = reader.result;
      await playOutputAudio(base64data);
    };
    reader.readAsDataURL(audioBlob);
  };

  const playOutputAudio = async (audioData) => {
    try {
      if (outputSound) {
        await outputSound.unloadAsync();
      }

      const { sound: newSound } = await Audio.Sound.createAsync(
        { uri: audioData },
        { shouldPlay: true }
      );

      setOutputSound(newSound);
      setIsPlaying(true);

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

  const stopOutputAudio = async () => {
    try {
      if (outputSound) {
        await outputSound.stopAsync();
        setIsPlaying(false);
      }
    } catch (error) {
      console.error('Ses durdurma hatası:', error);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.content}>
        <Text style={styles.title}>🔄 Ses → Ses Çevirici</Text>
        <Text style={styles.subtitle}>Sesinizi farklı bir sesle yeniden oluşturun</Text>

        {/* Ses Seçimi */}
        <View style={styles.voiceContainer}>
          <Text style={styles.label}>Çıkış Sesi Seçin:</Text>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={styles.voiceScroll}>
            {voices.map((voice) => (
              <TouchableOpacity
                key={voice.id}
                style={[
                  styles.voiceCard,
                  selectedVoice === voice.id && styles.selectedVoiceCard
                ]}
                onPress={() => setSelectedVoice(voice.id)}
              >
                <Text style={[
                  styles.voiceName,
                  selectedVoice === voice.id && styles.selectedVoiceName
                ]}>
                  {voice.name}
                </Text>
                <Text style={styles.voiceDescription}>{voice.description}</Text>
              </TouchableOpacity>
            ))}
          </ScrollView>
        </View>

        {/* Kayıt Butonları */}
        <View style={styles.buttonContainer}>
          <TouchableOpacity
            style={[styles.button, isRecording ? styles.stopButton : styles.recordButton]}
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
            disabled={isLoading || isRecording}
          >
            <Text style={styles.buttonText}>📁 Dosya Seç</Text>
          </TouchableOpacity>
        </View>

        {/* Loading */}
        {isLoading && (
          <View style={styles.loadingContainer}>
            <ActivityIndicator size="large" color="#1e3a8a" />
            <Text style={styles.loadingText}>
              {transcription ? 'Yeni ses oluşturuluyor...' : 'Ses metne çevriliyor...'}
            </Text>
          </View>
        )}

        {/* Transkripsiyon */}
        {transcription ? (
          <View style={styles.resultContainer}>
            <Text style={styles.resultTitle}>📝 Çevrilen Metin:</Text>
            <Text style={styles.transcriptionText}>{transcription}</Text>
          </View>
        ) : null}

        {/* Çıkış Ses Kontrolü */}
        {outputSound && (
          <View style={styles.outputContainer}>
            <Text style={styles.resultTitle}>🔊 Yeni Ses:</Text>
            <TouchableOpacity
              style={[styles.button, isPlaying ? styles.stopButton : styles.playButton]}
              onPress={isPlaying ? stopOutputAudio : () => outputSound.replayAsync()}
              disabled={isLoading}
            >
              <Text style={styles.buttonText}>
                {isPlaying ? '⏹️ Durdur' : '▶️ Çal'}
              </Text>
            </TouchableOpacity>
          </View>
        )}

        {/* Bilgi */}
        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>ℹ️ Nasıl Çalışır:</Text>
          <Text style={styles.infoText}>1. Ses kaydı yapın veya dosya seçin</Text>
          <Text style={styles.infoText}>2. Ses otomatik olarak metne çevrilir</Text>
          <Text style={styles.infoText}>3. Metin seçtiğiniz sesle yeniden oluşturulur</Text>
          <Text style={styles.infoText}>4. Sonucu dinleyin!</Text>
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
  voiceContainer: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#fbbf24', // Sarı etiket
  },
  voiceScroll: {
    marginBottom: 10,
  },
  voiceCard: {
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    padding: 15,
    borderRadius: 12,
    marginRight: 10,
    borderWidth: 2,
    borderColor: '#fbbf24', // Sarı kenarlık
    minWidth: 120,
  },
  selectedVoiceCard: {
    borderColor: '#1e3a8a', // Lacivert seçili kenarlık
    backgroundColor: '#e0e7ff', // Açık lacivert arka plan
  },
  voiceName: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1e3a8a', // Lacivert isim
    textAlign: 'center',
  },
  selectedVoiceName: {
    color: '#1e3a8a', // Lacivert seçili isim
  },
  voiceDescription: {
    fontSize: 12,
    color: '#374151', // Koyu gri açıklama
    textAlign: 'center',
    marginTop: 5,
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
  stopButton: {
    backgroundColor: '#dc2626', // Kırmızı durdur butonu
  },
  fileButton: {
    backgroundColor: '#1e3a8a', // Lacivert dosya butonu
    borderWidth: 2,
    borderColor: '#fbbf24',
  },
  playButton: {
    backgroundColor: '#f59e0b', // Turuncu çal butonu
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
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    borderWidth: 2,
    borderColor: '#fbbf24',
  },
  outputContainer: {
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    padding: 15,
    borderRadius: 12,
    marginBottom: 20,
    alignItems: 'center',
    borderWidth: 2,
    borderColor: '#fbbf24',
  },
  resultTitle: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#1e3a8a', // Lacivert başlık
  },
  transcriptionText: {
    fontSize: 14,
    color: '#374151', // Koyu gri metin
    lineHeight: 20,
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
