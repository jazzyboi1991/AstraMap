import { useCallback, useEffect, useRef, useState } from 'react';
import { DeviceMotion } from 'expo-sensors';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Location from 'expo-location';
import { AppState, Linking, Platform, StatusBar, StyleSheet, View } from 'react-native';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import { figmaWebHtml } from './figmaWebBundle';

// The exported bundle is inline in <head>. `defer` does not defer inline
// classic scripts, so make it a module to run after the body/root is parsed.
const appHtml = figmaWebHtml.replace('<script defer>', '<script type="module">');
const wrapDegrees = (degrees: number) => (degrees % 360 + 360) % 360;
const angleDelta = (target: number, current: number) => ((target - current + 540) % 360) - 180;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

type NativeMessage =
  | { type: 'ready' }
  | { type: 'mode'; mode: string; active: boolean; followDevice: boolean }
  | { type: 'requestCameraPermission' }
  | { type: 'requestLocation' }
  | { type: 'openLocationSettings' }
  | { type: 'cameraRect'; x: number; y: number; width: number; height: number; viewportWidth: number };
type NativeLocationStatus = 'loading' | 'ready' | 'denied' | 'error';
type CameraFrame = { left: number; top: number; width: number; height: number };

export default function FigmaMobile() {
  const web = useRef<WebView<{}>>(null);
  const [permission, requestPermission] = useCameraPermissions();
  const [mode, setMode] = useState('home');
  const [skyActive, setSkyActive] = useState(false);
  const [followDevice, setFollowDevice] = useState(true);
  const [frame, setFrame] = useState<CameraFrame | null>(null);
  const [containerWidth, setContainerWidth] = useState(0);
  const headingRef = useRef<number | null>(null);
  const smoothHeading = useRef<number | null>(null);
  const smoothPitch = useRef<number | null>(null);
  const smoothRoll = useRef<number | null>(null);
  const compassReading = useRef<{ az: number; quality: number } | null>(null);
  const lastMotionTimestamp = useRef<number | null>(null);
  const lastSent = useRef(0);
  const currentLocation = useRef<{ latitude: number; longitude: number; accuracy: number | null } | null>(null);
  const locationSubscription = useRef<Location.LocationSubscription | null>(null);
  const locationStatus = useRef<NativeLocationStatus>('loading');
  const locationRequestId = useRef(0);

  const inject = useCallback((message: Record<string, unknown>) => {
    const payload = JSON.stringify(message);
    web.current?.injectJavaScript(`window.__ASTRAMAP_RECEIVE_NATIVE__?.(${payload}); true;`);
  }, []);

  const reportLocationStatus = useCallback((status: NativeLocationStatus) => {
    locationStatus.current = status;
    inject({ type: 'locationStatus', status });
  }, [inject]);

  const locate = useCallback(async () => {
    const requestId = ++locationRequestId.current;
    locationSubscription.current?.remove();
    locationSubscription.current = null;
    if (!currentLocation.current) reportLocationStatus('loading');
    try {
      let permission = await Location.getForegroundPermissionsAsync();
      if (!permission.granted && permission.canAskAgain) permission = await Location.requestForegroundPermissionsAsync();
      if (requestId !== locationRequestId.current) return;
      if (!permission.granted) {
        reportLocationStatus('denied');
        return;
      }
      const initial = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.High });
      if (requestId !== locationRequestId.current) return;
      const onPosition = (coords: Location.LocationObjectCoords) => {
        if (requestId !== locationRequestId.current) return;
        const fix = { latitude: coords.latitude, longitude: coords.longitude, accuracy: coords.accuracy };
        currentLocation.current = fix;
        reportLocationStatus('ready');
        inject({ type: 'location', ...fix });
      };
      onPosition(initial.coords);
      try {
        locationSubscription.current = await Location.watchPositionAsync({ accuracy: Location.Accuracy.Balanced, timeInterval: 15000, distanceInterval: 20 }, update => onPosition(update.coords));
        if (requestId !== locationRequestId.current) { locationSubscription.current.remove(); locationSubscription.current = null; }
      } catch { /* A fresh current fix is sufficient when live updates are unavailable. */ }
    } catch {
      if (requestId === locationRequestId.current) reportLocationStatus('error');
    }
  }, [inject, reportLocationStatus]);

  const onMessage = useCallback(async (event: WebViewMessageEvent) => {
    let message: NativeMessage;
    try { message = JSON.parse(event.nativeEvent.data) as NativeMessage; } catch { return; }
    if (message.type === 'ready') {
      inject({ type: 'locationStatus', status: locationStatus.current });
      if (currentLocation.current) inject({ type: 'location', ...currentLocation.current });
      return;
    }
    if (message.type === 'requestLocation') {
      void locate();
      return;
    }
    if (message.type === 'openLocationSettings') {
      void Linking.openSettings();
      return;
    }
    if (message.type === 'mode') {
      setMode(message.mode);
      setSkyActive(message.active);
      setFollowDevice(message.followDevice);
      if (!message.active || message.mode !== 'ar') setFrame(null);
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
  }, [containerWidth, inject, locate, permission, requestPermission]);

  useEffect(() => {
    void locate();
    const subscription = AppState.addEventListener('change', state => {
      if (state === 'active') void locate();
    });
    return () => { subscription.remove(); locationRequestId.current += 1; locationSubscription.current?.remove(); locationSubscription.current = null; };
  }, [locate]);

  useEffect(() => {
    const shouldTrack = skyActive && (mode === 'ar' ? Boolean(permission?.granted) : followDevice);
    if (!shouldTrack) return;
    let active = true;
    let headingSubscription: Location.LocationSubscription | undefined;
    const sendSensors = (pitch: number, roll: number) => {
      if (!active || headingRef.current === null) return;
      const now = Date.now();
      const interval = mode === 'ar' ? 45 : 90;
      if (now - lastSent.current < interval) return;
      lastSent.current = now;
      inject({ type: 'sensors', az: headingRef.current, alt: clamp(pitch, -5, 85), roll });
    };
    void (async () => {
      headingSubscription = await Location.watchHeadingAsync(result => {
        const raw = result.trueHeading >= 0 ? result.trueHeading : result.magHeading;
        if (!Number.isFinite(raw)) return;
        const quality = clamp(result.accuracy / 3, 0, 1);
        compassReading.current = { az: wrapDegrees(raw), quality };
        // Seed from the compass while the phone is still aimed away from the zenith.
        if (smoothHeading.current === null && (smoothPitch.current === null || smoothPitch.current < 55)) {
          smoothHeading.current = wrapDegrees(raw);
          headingRef.current = smoothHeading.current;
        }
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
      // Gravity projected onto the screen plane gives camera roll relative to
      // world-up. Near the zenith that projection vanishes, so retain the last
      // stable roll measurement.
      const screenUpMagnitude = Math.hypot(gravity.x, gravity.y);
      if (screenUpMagnitude > magnitude * 0.12) {
        const rawRoll = Math.atan2(-gravity.x, -gravity.y) * 180 / Math.PI;
        smoothRoll.current = smoothRoll.current === null
          ? wrapDegrees(rawRoll)
          : wrapDegrees(smoothRoll.current + clamp(angleDelta(rawRoll, smoothRoll.current), -8, 8) * 0.22);
      }

      const timestamp = gravity.timestamp;
      const previousTimestamp = lastMotionTimestamp.current;
      const deltaSeconds = previousTimestamp === null ? 0 : clamp(timestamp - previousTimestamp, 0, 0.1);
      lastMotionTimestamp.current = timestamp;

      if (smoothHeading.current !== null && deltaSeconds > 0 && event.rotationRate) {
        // Expo maps iOS rates as alpha=Z, beta=Y, gamma=X; Android maps X/Y/Z.
        const omega = Platform.OS === 'ios'
          ? { x: event.rotationRate.gamma, y: event.rotationRate.beta, z: event.rotationRate.alpha }
          : { x: event.rotationRate.alpha, y: event.rotationRate.beta, z: event.rotationRate.gamma };
        const up = { x: -gravity.x / magnitude, y: -gravity.y / magnitude, z: -gravity.z / magnitude };
        // Compass azimuth increases clockwise, opposite the right-hand gyro convention.
        const azimuthRate = -(omega.x * up.x + omega.y * up.y + omega.z * up.z);
        smoothHeading.current = wrapDegrees(smoothHeading.current + azimuthRate * deltaSeconds);
      }

      const compass = compassReading.current;
      if (smoothHeading.current !== null && compass && deltaSeconds > 0) {
        // As the camera points high, azimuth becomes poorly observable. Let the gyro
        // carry direction there and let the compass correct drift gradually below 70°.
        const elevation = Math.max(0, smoothPitch.current);
        const tiltConfidence = clamp((70 - elevation) / 30, 0, 1);
        const maxCorrection = 12 * deltaSeconds * tiltConfidence * compass.quality;
        const correction = clamp(angleDelta(compass.az, smoothHeading.current), -maxCorrection, maxCorrection);
        smoothHeading.current = wrapDegrees(smoothHeading.current + correction);
      }

      if (smoothHeading.current !== null) headingRef.current = smoothHeading.current;
      sendSensors(smoothPitch.current, smoothRoll.current ?? 0);
    });
    return () => {
      active = false;
      headingSubscription?.remove();
      motionSubscription.remove();
      headingRef.current = null;
      smoothHeading.current = null;
      smoothPitch.current = null;
      smoothRoll.current = null;
      compassReading.current = null;
      lastMotionTimestamp.current = null;
    };
  }, [followDevice, inject, mode, permission?.granted, skyActive]);

  return <View style={styles.root} onLayout={event => { const width = event.nativeEvent.layout.width; if (width !== containerWidth) setContainerWidth(width); }}>
    <StatusBar barStyle="light-content" />
    {skyActive && mode === 'ar' && permission?.granted && frame && <CameraView style={[styles.camera, frame]} facing="back" active />}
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
