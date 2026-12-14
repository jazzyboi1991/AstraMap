import { useCallback, useEffect, useRef, useState } from 'react';
import { DeviceMotion } from 'expo-sensors';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { StatusBar, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { figmaWebHtml } from './figmaWebBundle';

// The exported bundle is inline in <head>. `defer` does not defer inline
// classic scripts, so make it a module to run after the body/root is parsed.
const appHtml = figmaWebHtml.replace('<script defer>', '<script type="module">');

type NativeMessage =
  | { type: 'ready' }
  | { type: 'mode'; mode: string }
  | { type: 'requestCameraPermission' }
  | { type: 'useCityLocation' }
  | { type: 'cameraRect'; x: number; y: number; width: number; height: number; viewportWidth: number };
type CameraFrame = { left: number; top: number; width: number; height: number };

export default function FigmaMobile() {
  const web = useRef<WebView<{}>>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState('home');
  const [frame, setFrame] = useState<CameraFrame | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const headingRef = useRef<number | null>(null);
  const smoothHeading = useRef<number | null>(null);
  const smoothPitch = useRef<number | null>(null);
  const lastSent = useRef(0);
  const currentLocation = useRef<{ latitude: number; longitude: number; accuracy: number | null } | null>(null);
  const locationSubscription = useRef<Location.LocationSubscription | null>(null);

  const inject = useCallback((message: Record<string, unknown>) => {
    const payload = JSON.stringify(message);
    web.current?.injectJavaScript(`window.__ASTRAMAP_RECEIVE_NATIVE__?.(${payload}); true;`);
  }, []);

  const onMessage = useCallback(async (event: WebViewMessageEvent) => {
    let message: NativeMessage;
    try { message = JSON.parse(event.nativeEvent.data) as NativeMessage; } catch { return; }
    if (message.type === 'ready') {
      if (currentLocation.current) inject({ type: 'location', ...currentLocation.current });
      return;
    }
    if (message.type === 'useCityLocation') {
      locationSubscription.current?.remove();
      locationSubscription.current = null;
      currentLocation.current = null;
      return;
    }
    if (message.type === 'mode') {
      setMode(message.mode);
      if (message.mode !== 'ar') setFrame(null);
      return;
    }
    if (message.type === 'requestCameraPermission') {
      const result = permission?.granted ? permission : await requestPermission();
      inject({ type: 'cameraPermission', granted: Boolean(result.granted) });
      if (!result.granted) setFrame(null);
      return;
    }
    if (message.type === 'cameraRect' && containerWidth > 0) {
      const scale = containerWidth / message.viewportWidth;
      setFrame({ left: message.x * scale, top: message.y * scale, width: message.width * scale, height: message.height * scale });
    }
  }, [containerWidth, inject, permission, requestPermission]);

  useEffect(() => {
    let active = true;
    const onPosition = (coords: Location.LocationObjectCoords) => {
      const fix = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
      currentLocation.current = fix;
      inject({ type: 'location', ...fix });
    };
    void (async () => {
      try {
        const permission = await Location.getForegroundPermissionsAsync();
        if (!permission.granted) return;
        const initial = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        if (!active) return;
        onPosition(initial.coords);
        locationSubscription.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 15000, distanceInterval: 25 }, update => {
          if (active) onPosition(update.coords);
        });
        if (!active) { locationSubscription.current.remove(); locationSubscription.current = null; }
      } catch { /* The city selector remains available if the device location is unavailable. */ }
    })();
    return () => { active = false; locationSubscription.current?.remove(); locationSubscription.current = null; };
  }, [inject]);

  useEffect(() => {
    if (mode !== 'ar' || !permission?.granted) return;
    let active = true;
    let headingSubscription: Location.LocationSubscription | undefined;
    const sendSensors = (pitch: number) => {
      if (!active || headingRef.current === null) return;
      const now = Date.now();
      if (now - lastSent.current < 45) return;
      lastSent.current = now;
      inject({ type: 'sensors', az: headingRef.current, alt: pitch });
    };
    void (async () => {
      headingSubscription = await Location.watchHeadingAsync(result => {
      const raw = result.trueHeading >= 0 ? result.trueHeading : result.magHeading;
      if (!Number.isFinite(raw)) return;
      if (smoothHeading.current === null) smoothHeading.current = raw;
      else {
        const delta = ((raw - smoothHeading.current + 540) % 360) - 180;
        smoothHeading.current = (smoothHeading.current + delta * 0.24 + 360) % 360;
      }
      headingRef.current = smoothHeading.current;
      });
      if (!active) headingSubscription.remove();
    })().catch(() => { headingRef.current = null; });

    DeviceMotion.setUpdateInterval(50);
    const motionSubscription = DeviceMotion.addListener(event => {
      const gravity = event.accelerationIncludingGravity;
      if (!gravity) return;
      // Portrait rear-camera elevation from the gravity vector (screen normal is -Z).
      const magnitude = Math.hypot(gravity.x, gravity.y, gravity.z);
      if (magnitude < 7 || magnitude > 13) return;
      const rawPitch = Math.asin(Math.max(-1, Math.min(1, gravity.z / magnitude))) * 180 / Math.PI;
      smoothPitch.current = smoothPitch.current === null ? rawPitch : smoothPitch.current + (rawPitch - smoothPitch.current) * 0.22;
      sendSensors(smoothPitch.current);
    });
    return () => {
      active = false;
      headingSubscription?.remove();
      motionSubscription.remove();
      headingRef.current = null;
      smoothHeading.current = null;
      smoothPitch.current = null;
    };
  }, [inject, mode, permission?.granted]);

  return <View style={styles.root} onLayout={event => { const width = event.nativeEvent.layout.width; if (width !== containerWidth) setContainerWidth(width); }}>
    <StatusBar barStyle="light-content" />
    {mode === 'ar' && permission?.granted && frame && <CameraView style={[styles.camera, frame]} facing="back" active />}
    <WebView
      ref={web}
      source={{ html: appHtml, baseUrl: 'https://astramap.local/' }}
      originWhitelist={['*']}
      javaScriptEnabled
      domStorageEnabled
      allowsInlineMediaPlayback
      mediaPlaybackRequiresUserAction={false}
      onMessage={onMessage}
      style={styles.web}
      androidLayerType="software"
      injectedJavaScriptBeforeContentLoaded="document.documentElement.style.backgroundColor='transparent'; true;"
      setSupportMultipleWindows={false}
    />
  </View>;
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: '#090D17' },
  web: { ...StyleSheet.absoluteFill, backgroundColor: 'transparent', zIndex: 1 },
  camera: { position: 'absolute', zIndex: 0, borderRadius: 13, overflow: 'hidden', backgroundColor: 'transparent' },
});
