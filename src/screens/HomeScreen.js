import { StyleSheet, Text, View, TouchableOpacity, Dimensions, ScrollView } from 'react-native';
import React from 'react';

const { width } = Dimensions.get('window');

function HomeScreen({ navigation }) {
  return (
    <ScrollView style={styles.container} contentContainerStyle={styles.contentContainer}>
      <View style={styles.header}>
        <View style={styles.iconContainer}>
          <Text style={styles.mainIcon}>🐦</Text>
        </View>
        <Text style={styles.title}>SpechAI</Text>
        <Text style={styles.subtitle}>AI destekli ses teknolojisi ile geleceğe uçun</Text>
      </View>

      <View style={styles.cardContainer}>
        <TouchableOpacity
          style={[styles.card, styles.primaryCard]}
          onPress={() => navigation.navigate('Ses-Metin Çevirici')}
          activeOpacity={0.8}
        >
          <View style={styles.cardIcon}>
            <Text style={styles.cardIconText}>🎤</Text>
          </View>
          <Text style={styles.cardTitle}>Sesi Metine Çevir</Text>
          <Text style={styles.cardDescription}>
            Sesli kayıtlarınızı anında metne dönüştürün
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, styles.secondaryCard]}
          onPress={() => navigation.navigate('Metin-Ses Çevirici')}
          activeOpacity={0.8}
        >
          <View style={styles.cardIcon}>
            <Text style={styles.cardIconText}>🔊</Text>
          </View>
          <Text style={styles.cardTitle}>Metini Sese Çevir</Text>
          <Text style={styles.cardDescription}>
            Metinlerinizi doğal sese dönüştürün
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.card, styles.tertiaryCard]}
          onPress={() => navigation.navigate('Ses-Ses Çevirici')}
          activeOpacity={0.8}
        >
          <View style={styles.cardIcon}>
            <Text style={styles.cardIconText}>🔄</Text>
          </View>
          <Text style={styles.cardTitle}>Sesi Farklı Sese Çevir</Text>
          <Text style={styles.cardDescription}>
            Sesinizi farklı seslerle yeniden oluşturun
          </Text>
        </TouchableOpacity>

      </View>

      <View style={styles.footer}>
        <Text style={styles.footerText}>ElevenLabs API ile güçlendirilmiştir</Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#0f172a', // Daha koyu lacivert arka plan
  },
  contentContainer: {
    flexGrow: 1,
  },
  header: {
    alignItems: 'center',
    paddingTop: 80,
    paddingBottom: 50,
    paddingHorizontal: 20,
    backgroundColor: 'linear-gradient(135deg, #1e3a8a 0%, #0f172a 100%)',
  },
  iconContainer: {
    width: 100,
    height: 100,
    borderRadius: 50,
    backgroundColor: '#fbbf24', // Sarı arka plan
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 25,
    shadowColor: '#fbbf24',
    shadowOffset: {
      width: 0,
      height: 12,
    },
    shadowOpacity: 0.6,
    shadowRadius: 20,
    elevation: 12,
    borderWidth: 3,
    borderColor: '#ffffff',
  },
  mainIcon: {
    fontSize: 48,
  },
  title: {
    fontSize: 36,
    fontWeight: '800',
    color: '#fbbf24', // Sarı başlık
    marginBottom: 12,
    textAlign: 'center',
    letterSpacing: 1,
  },
  subtitle: {
    fontSize: 18,
    color: '#cbd5e1', // Daha açık gri alt başlık
    textAlign: 'center',
    lineHeight: 26,
    fontWeight: '300',
  },
  cardContainer: {
    paddingHorizontal: 24,
    paddingTop: 30,
    paddingBottom: 30,
  },
  card: {
    backgroundColor: '#ffffff',
    borderRadius: 20,
    padding: 28,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: {
      width: 0,
      height: 8,
    },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 8,
    borderWidth: 1,
    borderColor: '#e2e8f0',
    transform: [{ scale: 1 }],
  },
  primaryCard: {
    borderLeftWidth: 8,
    borderLeftColor: '#fbbf24', // Sarı sol kenarlık
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    shadowColor: '#fbbf24',
    shadowOpacity: 0.3,
  },
  secondaryCard: {
    borderLeftWidth: 8,
    borderLeftColor: '#1e3a8a', // Lacivert sol kenarlık
    backgroundColor: '#e0e7ff', // Açık lacivert arka plan
    shadowColor: '#1e3a8a',
    shadowOpacity: 0.3,
  },
  tertiaryCard: {
    borderLeftWidth: 8,
    borderLeftColor: '#f59e0b', // Turuncu sol kenarlık
    backgroundColor: '#fef3c7', // Açık sarı arka plan
    shadowColor: '#f59e0b',
    shadowOpacity: 0.3,
  },
  quaternaryCard: {
    borderLeftWidth: 8,
    borderLeftColor: '#8b5cf6',
  },
  cardIcon: {
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#1e3a8a', // Lacivert arka plan
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 20,
    shadowColor: '#1e3a8a',
    shadowOffset: {
      width: 0,
      height: 4,
    },
    shadowOpacity: 0.3,
    shadowRadius: 8,
    elevation: 4,
  },
  cardIconText: {
    fontSize: 28,
  },
  cardTitle: {
    fontSize: 22,
    fontWeight: '700',
    color: '#1e3a8a', // Lacivert başlık
    marginBottom: 12,
    letterSpacing: 0.5,
  },
  cardDescription: {
    fontSize: 15,
    color: '#475569', // Daha koyu gri açıklama
    lineHeight: 22,
    fontWeight: '400',
  },
  footer: {
    paddingHorizontal: 24,
    paddingBottom: 50,
    alignItems: 'center',
  },
  footerText: {
    fontSize: 14,
    color: '#94a3b8', // Açık gri footer
    textAlign: 'center',
    fontWeight: '300',
  },
});

export default HomeScreen;
