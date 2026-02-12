import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Image,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';

// Default endpoint. Users can update this directly in the app UI.
const DEFAULT_AI_ENDPOINT = 'https://your-ai-service.example.com/transform-angle';

const ANGLES = [
  { label: 'Front', value: 'front' },
  { label: 'Side', value: 'side' },
  { label: 'Top', value: 'top' },
  { label: '45-degree', value: '45-degree' },
];

export default function App() {
  const [selectedImage, setSelectedImage] = useState(null);
  const [selectedAngle, setSelectedAngle] = useState('front');
  const [resultImageUri, setResultImageUri] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');
  const [endpoint, setEndpoint] = useState(DEFAULT_AI_ENDPOINT);

  const canTransform = useMemo(
    () => Boolean(selectedImage?.uri) && !isLoading && Boolean(endpoint.trim()),
    [selectedImage, isLoading, endpoint]
  );

  // Opens the system image picker so the user can upload a photo.
  const pickImage = async () => {
    setErrorMessage('');
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();

    if (!permission.granted) {
      Alert.alert('Permission required', 'Please allow photo library access to upload an image.');
      return;
    }

    const pickerResult = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ImagePicker.MediaTypeOptions.Images,
      quality: 1,
      allowsEditing: false,
    });

    if (!pickerResult.canceled && pickerResult.assets?.length) {
      setSelectedImage(pickerResult.assets[0]);
      setResultImageUri('');
    }
  };

  // Sends the uploaded image with the selected angle to an AI endpoint.
  const transformImage = async () => {
    if (!selectedImage?.uri) {
      Alert.alert('No image selected', 'Please upload a photo first.');
      return;
    }

    if (!endpoint.trim()) {
      Alert.alert('AI endpoint required', 'Please provide a valid AI endpoint URL.');
      return;
    }

    setIsLoading(true);
    setErrorMessage('');

    try {
      const formData = new FormData();

      formData.append('angle', selectedAngle);
      formData.append('image', {
        uri: selectedImage.uri,
        name: selectedImage.fileName || 'upload.jpg',
        type: selectedImage.mimeType || 'image/jpeg',
      });

      const response = await fetch(endpoint.trim(), {
        method: 'POST',
        headers: {
          Accept: 'application/json',
        },
        body: formData,
      });

      if (!response.ok) {
        const responseText = await response.text();
        throw new Error(`Request failed (${response.status}): ${responseText || 'No details provided'}`);
      }

      // Expected shape: { imageUrl: "https://..." } or { base64Image: "..." }
      const data = await response.json();

      if (data.imageUrl) {
        setResultImageUri(data.imageUrl);
      } else if (data.base64Image) {
        setResultImageUri(`data:image/jpeg;base64,${data.base64Image}`);
      } else {
        throw new Error('AI response did not include imageUrl or base64Image.');
      }
    } catch (error) {
      const message = error?.message || 'Please try again.';
      setErrorMessage(message);
      Alert.alert('Transformation failed', message);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <KeyboardAvoidingView
        style={styles.flexFill}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView contentContainerStyle={styles.container} keyboardShouldPersistTaps="handled">
          <Text style={styles.title}>ImAngleChanger</Text>
          <Text style={styles.subtitle}>Upload a photo and generate new camera angles with AI.</Text>

          <Text style={styles.inputLabel}>AI endpoint URL</Text>
          <TextInput
            value={endpoint}
            onChangeText={setEndpoint}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            placeholder="https://your-api.com/transform"
            style={styles.endpointInput}
          />

          <TouchableOpacity style={styles.uploadButton} onPress={pickImage}>
            <Text style={styles.uploadButtonText}>Upload Photo</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>Original image</Text>
          {selectedImage?.uri ? (
            <Image source={{ uri: selectedImage.uri }} style={styles.previewImage} />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderText}>No photo selected</Text>
            </View>
          )}

          <Text style={styles.sectionTitle}>Choose camera angle</Text>
          <View style={styles.anglesWrap}>
            {ANGLES.map((angle) => {
              const active = selectedAngle === angle.value;
              return (
                <TouchableOpacity
                  key={angle.value}
                  style={[styles.angleButton, active && styles.angleButtonActive]}
                  onPress={() => setSelectedAngle(angle.value)}
                >
                  <Text style={[styles.angleButtonText, active && styles.angleButtonTextActive]}>
                    {angle.label}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <TouchableOpacity
            style={[styles.transformButton, !canTransform && styles.transformButtonDisabled]}
            disabled={!canTransform}
            onPress={transformImage}
          >
            <Text style={styles.transformButtonText}>
              {isLoading ? 'Generating...' : `Generate ${selectedAngle} view`}
            </Text>
          </TouchableOpacity>

          {isLoading && <ActivityIndicator size="large" color="#1D4ED8" style={styles.loader} />}

          {errorMessage ? <Text style={styles.errorText}>{errorMessage}</Text> : null}

          <Text style={styles.sectionTitle}>AI result</Text>
          {resultImageUri ? (
            <Image source={{ uri: resultImageUri }} style={styles.resultImage} />
          ) : (
            <View style={styles.placeholder}>
              <Text style={styles.placeholderText}>No transformed image yet</Text>
            </View>
          )}
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  flexFill: {
    flex: 1,
  },
  container: {
    padding: 20,
    gap: 16,
    paddingBottom: 30,
  },
  title: {
    fontSize: 28,
    fontWeight: '700',
    color: '#0F172A',
  },
  subtitle: {
    fontSize: 14,
    color: '#334155',
  },
  inputLabel: {
    fontSize: 13,
    color: '#0F172A',
    fontWeight: '600',
    marginBottom: -8,
  },
  endpointInput: {
    backgroundColor: '#FFFFFF',
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderRadius: 10,
    paddingHorizontal: 12,
    paddingVertical: 11,
    fontSize: 14,
    color: '#0F172A',
  },
  uploadButton: {
    backgroundColor: '#2563EB',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  uploadButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
  previewImage: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
  },
  placeholder: {
    width: '100%',
    height: 220,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#CBD5E1',
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F1F5F9',
  },
  placeholderText: {
    color: '#475569',
    textAlign: 'center',
    paddingHorizontal: 16,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '600',
    color: '#0F172A',
  },
  anglesWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  angleButton: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
    borderColor: '#94A3B8',
    backgroundColor: '#FFFFFF',
  },
  angleButtonActive: {
    borderColor: '#1D4ED8',
    backgroundColor: '#DBEAFE',
  },
  angleButtonText: {
    color: '#334155',
    fontWeight: '500',
  },
  angleButtonTextActive: {
    color: '#1E3A8A',
  },
  transformButton: {
    backgroundColor: '#1D4ED8',
    borderRadius: 10,
    paddingVertical: 14,
    alignItems: 'center',
  },
  transformButtonDisabled: {
    backgroundColor: '#93C5FD',
  },
  transformButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '700',
  },
  loader: {
    marginTop: 8,
  },
  errorText: {
    color: '#B91C1C',
    fontSize: 13,
  },
  resultImage: {
    width: '100%',
    height: 260,
    borderRadius: 12,
    backgroundColor: '#E2E8F0',
    marginBottom: 24,
  },
});
